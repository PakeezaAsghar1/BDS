import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { renderEdgeEmail } from '../_shared/emailTemplates.ts';

function computeNextBackoffIso(nextRetryCount: number): string {
  const baseSeconds = Math.min(3600, 30 * Math.pow(2, Math.max(0, nextRetryCount - 1)));
  return new Date(Date.now() + baseSeconds * 1000).toISOString();
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const resendApiKey = Deno.env.get('RESEND_API_KEY') || '';
    const emailFrom = Deno.env.get('EMAIL_FROM') || 'BDS UET Narowal <bdssuet@gmail.com>';
    const appUrl = Deno.env.get('APP_URL') || 'https://bdsuet.org';

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Missing Supabase service configuration.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json().catch(() => ({}));
    const limit = Math.min(25, Math.max(1, Number(body?.limit || 10)));
    const workerId = `edge-worker-${crypto.randomUUID().slice(0, 8)}`;

    // Claim queued rows atomically with FOR UPDATE SKIP LOCKED
    const { data: batch, error: claimErr } = await supabase.rpc('claim_email_outbox_batch', {
      p_worker_id: workerId,
      p_limit: limit,
    });

    if (claimErr) {
      return jsonResponse({ error: claimErr.message }, 500);
    }

    const items = Array.isArray(batch) ? batch : [];
    const results: Array<{ outboxId: string; status: string; error?: string }> = [];

    for (const item of items) {
      const attemptNumber = Number(item.retry_count || 0) + 1;

      try {
        // Respect optional notification preferences while NEVER blocking essential emails
        if (!item.is_essential) {
          const { data: pref } = await supabase
            .from('email_preferences')
            .select('*')
            .eq('email', String(item.recipient_email).toLowerCase())
            .maybeSingle();

          if (pref) {
            const eventType = String(item.event_type || '');
            const optedOut =
              (eventType === 'system.event_reminder' && pref.event_reminders_enabled === false) ||
              (eventType === 'system.important_announcement' && pref.announcements_enabled === false) ||
              (eventType.startsWith('admin.') && pref.admin_digests_enabled === false) ||
              (!eventType.startsWith('admin.') && pref.status_updates_enabled === false);

            if (optedOut) {
              await supabase
                .from('email_outbox')
                .update({
                  status: 'cancelled',
                  delivery_status: 'cancelled',
                  last_error: 'Recipient opted out of this optional notification category.',
                  locked_at: null,
                  locked_by: null,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', item.outbox_id);
              results.push({ outboxId: item.outbox_id, status: 'cancelled' });
              continue;
            }
          }
        }

        if (!resendApiKey) {
          const nextRetryAt = computeNextBackoffIso(attemptNumber);
          const exhausted = attemptNumber >= Number(item.max_retries || 5);
          await supabase.from('email_delivery_attempts').insert({
            id: `att-${crypto.randomUUID().replace(/-/g, '')}`,
            outbox_id: item.outbox_id,
            event_id: item.event_id,
            attempt_number: attemptNumber,
            status: 'failed',
            provider: 'resend',
            error_message: 'RESEND_API_KEY secret is not configured in Edge Function environment.',
            is_uncertain_outcome: false,
          });
          await supabase
            .from('email_outbox')
            .update({
              status: exhausted ? 'failed' : 'queued',
              delivery_status: exhausted ? 'failed' : 'queued',
              retry_count: attemptNumber,
              next_retry_at: nextRetryAt,
              last_error: 'RESEND_API_KEY secret is not configured.',
              locked_at: null,
              locked_by: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', item.outbox_id);
          results.push({ outboxId: item.outbox_id, status: 'queued', error: 'RESEND_API_KEY not configured' });
          continue;
        }

        const rendered = renderEdgeEmail(item.event_type, item.event_payload || {}, appUrl);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);

        let resendResponse: Response;
        try {
          resendResponse = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            signal: controller.signal,
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
              'Idempotency-Key': String(item.idempotency_key),
            },
            body: JSON.stringify({
              from: emailFrom,
              to: [item.recipient_email],
              subject: rendered.subject,
              html: rendered.html,
              text: rendered.text,
            }),
          });
        } finally {
          clearTimeout(timeoutId);
        }

        const resData = await resendResponse.json().catch(() => ({}));
        if (resendResponse.ok && resData?.id) {
          const nowIso = new Date().toISOString();
          await supabase.from('email_delivery_attempts').insert({
            id: `att-${crypto.randomUUID().replace(/-/g, '')}`,
            outbox_id: item.outbox_id,
            event_id: item.event_id,
            attempt_number: attemptNumber,
            status: 'accepted',
            http_status: resendResponse.status,
            provider: 'resend',
            provider_message_id: String(resData.id),
            is_uncertain_outcome: false,
          });
          await supabase
            .from('email_outbox')
            .update({
              status: 'sent',
              delivery_status: 'accepted_by_provider',
              retry_count: attemptNumber,
              sent_at: nowIso,
              provider_message_id: String(resData.id),
              last_error: null,
              locked_at: null,
              locked_by: null,
              updated_at: nowIso,
            })
            .eq('id', item.outbox_id);

          results.push({ outboxId: item.outbox_id, status: 'accepted_by_provider' });
        } else {
          const isUncertain = resendResponse.status >= 500 || resendResponse.status === 429;
          const errMsg = String(resData?.message || `Resend HTTP ${resendResponse.status}`);
          const exhausted = attemptNumber >= Number(item.max_retries || 5);
          await supabase.from('email_delivery_attempts').insert({
            id: `att-${crypto.randomUUID().replace(/-/g, '')}`,
            outbox_id: item.outbox_id,
            event_id: item.event_id,
            attempt_number: attemptNumber,
            status: isUncertain ? 'uncertain' : 'failed',
            http_status: resendResponse.status,
            provider: 'resend',
            error_message: errMsg,
            is_uncertain_outcome: isUncertain,
          });
          await supabase
            .from('email_outbox')
            .update({
              status: exhausted ? 'failed' : 'queued',
              delivery_status: exhausted ? 'failed' : 'queued',
              retry_count: attemptNumber,
              next_retry_at: computeNextBackoffIso(attemptNumber),
              last_error: errMsg,
              locked_at: null,
              locked_by: null,
              updated_at: new Date().toISOString(),
            })
            .eq('id', item.outbox_id);

          results.push({ outboxId: item.outbox_id, status: exhausted ? 'failed' : 'queued', error: errMsg });
        }
      } catch (err: unknown) {
        const isTimeoutOrNetwork = err instanceof Error && (err.name === 'AbortError' || /network|fetch/i.test(err.message));
        const errMsg = err instanceof Error ? err.message : 'Uncertain provider failure';
        const exhausted = attemptNumber >= Number(item.max_retries || 5);

        await supabase.from('email_delivery_attempts').insert({
          id: `att-${crypto.randomUUID().replace(/-/g, '')}`,
          outbox_id: item.outbox_id,
          event_id: item.event_id,
          attempt_number: attemptNumber,
          status: isTimeoutOrNetwork ? 'uncertain' : 'failed',
          provider: 'resend',
          error_message: errMsg,
          is_uncertain_outcome: isTimeoutOrNetwork,
        });

        await supabase
          .from('email_outbox')
          .update({
            status: exhausted ? 'failed' : 'queued',
            delivery_status: exhausted ? 'failed' : 'queued',
            retry_count: attemptNumber,
            next_retry_at: computeNextBackoffIso(attemptNumber),
            last_error: errMsg,
            locked_at: null,
            locked_by: null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', item.outbox_id);

        results.push({ outboxId: item.outbox_id, status: exhausted ? 'failed' : 'queued', error: errMsg });
      }
    }

    return jsonResponse({ processed: results.length, workerId, results });
  } catch (err: unknown) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Worker failure' }, 500);
  }
});
