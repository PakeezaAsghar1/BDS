import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

async function verifySvixSignature(
  payload: string,
  headers: Headers,
  secret: string
): Promise<boolean> {
  if (!secret) return true;
  const svixId = headers.get('svix-id');
  const svixTimestamp = headers.get('svix-timestamp');
  const svixSignature = headers.get('svix-signature');
  if (!svixId || !svixTimestamp || !svixSignature) return false;

  const signedContent = `${svixId}.${svixTimestamp}.${payload}`;
  const rawKey = secret.startsWith('whsec_') ? secret.slice(6) : secret;
  const keyBytes = Uint8Array.from(atob(rawKey), (c) => c.charCodeAt(0));
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(signedContent));
  const expected = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));

  return svixSignature.split(' ').some((entry) => {
    const [, val] = entry.split(',');
    return val === expected;
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const rawBody = await req.text();
    const webhookSecret = Deno.env.get('RESEND_WEBHOOK_SECRET') || '';
    const valid = await verifySvixSignature(rawBody, req.headers, webhookSecret);
    if (!valid) {
      return jsonResponse({ error: 'Invalid Resend webhook signature.' }, 401);
    }

    const event = JSON.parse(rawBody);
    const providerMessageId = String(event?.data?.email_id || event?.data?.id || '');
    const eventType = String(event?.type || '');

    if (!providerMessageId) {
      return jsonResponse({ ignored: true }, 200);
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Missing Supabase service configuration.' }, 500);
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const nowIso = new Date().toISOString();

    let nextDeliveryStatus = 'accepted_by_provider';
    let nextOutboxStatus = 'sent';
    let deliveredAt: string | null = null;
    let lastError: string | null = null;

    if (eventType === 'email.delivered') {
      nextDeliveryStatus = 'delivered';
      deliveredAt = nowIso;
    } else if (eventType === 'email.bounced') {
      nextDeliveryStatus = 'bounced';
      nextOutboxStatus = 'failed';
      lastError = String(event?.data?.bounce?.message || 'Email bounced by recipient server.');
    } else if (eventType === 'email.complained') {
      nextDeliveryStatus = 'complained';
      nextOutboxStatus = 'failed';
      lastError = 'Recipient marked message as spam complaint.';
    } else if (eventType === 'email.delivery_delayed') {
      nextDeliveryStatus = 'accepted_by_provider';
    }

    const { error } = await supabase
      .from('email_outbox')
      .update({
        status: nextOutboxStatus,
        delivery_status: nextDeliveryStatus,
        ...(deliveredAt ? { delivered_at: deliveredAt } : {}),
        ...(lastError ? { last_error: lastError } : {}),
        updated_at: nowIso,
      })
      .eq('provider_message_id', providerMessageId);

    if (error) {
      return jsonResponse({ error: error.message }, 500);
    }

    return jsonResponse({ ok: true, providerMessageId, deliveryStatus: nextDeliveryStatus }, 200);
  } catch (err: unknown) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Webhook processing failed' }, 400);
  }
});
