import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse({ error: 'Supabase service credentials not configured.' }, 500);
    }

    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Unauthorized: Missing Bearer token.' }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey || serviceRoleKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userRes, error: authErr } = await userClient.auth.getUser(token);
    if (authErr || !userRes?.user?.email) {
      return jsonResponse({ error: 'Unauthorized: Invalid or expired Supabase Auth token.' }, 401);
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const callerEmail = userRes.user.email.toLowerCase();

    // Verify caller's authoritative role from database tables (never trust client body role)
    const [{ data: adminRow }, { data: teamRow }] = await Promise.all([
      adminClient.from('admin_users').select('*').ilike('email', callerEmail).maybeSingle(),
      adminClient.from('team_users').select('*').ilike('email', callerEmail).maybeSingle(),
    ]);

    const actorRole =
      adminRow && adminRow.status === 'Active'
        ? 'admin'
        : teamRow && teamRow.verification_status === 'Verified' && teamRow.status === 'Active'
        ? 'coordinator'
        : 'donor';
    const actorId = adminRow?.id || teamRow?.id || userRes.user.id;
    const actorName = adminRow?.name || teamRow?.name || callerEmail;

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || '');

    if (action === 'team_decision') {
      if (actorRole !== 'admin') {
        return jsonResponse({ error: 'Forbidden: Only active administrators can approve or reject team applications.' }, 403);
      }
      const { data, error } = await adminClient.rpc('process_team_application_decision', {
        p_actor_id: actorId,
        p_actor_name: actorName,
        p_actor_role: actorRole,
        p_account_id: body.accountId,
        p_target_status: body.targetStatus,
        p_custom_special_id: body.customSpecialId || null,
        p_notes: body.notes || null,
      });
      if (error) {
        const statusCode = error.code === '42501' ? 403 : error.code === '23505' || error.code === 'P0001' ? 409 : 400;
        return jsonResponse({ error: error.message }, statusCode);
      }
      return jsonResponse(data, 200);
    }

    if (action === 'donor_decision') {
      if (actorRole !== 'admin' && actorRole !== 'coordinator') {
        return jsonResponse({ error: 'Forbidden: Only admins or verified coordinators can verify donors.' }, 403);
      }
      const { data, error } = await adminClient.rpc('process_donor_verification_decision', {
        p_actor_id: actorId,
        p_actor_name: actorName,
        p_actor_role: actorRole,
        p_donor_id: body.donorId,
        p_target_status: body.targetStatus,
        p_notes: body.notes || null,
      });
      if (error) {
        const statusCode = error.code === '42501' ? 403 : error.code === '23505' ? 409 : 400;
        return jsonResponse({ error: error.message }, statusCode);
      }
      return jsonResponse(data, 200);
    }

    if (action === 'request_decision') {
      if (actorRole !== 'admin' && actorRole !== 'coordinator') {
        return jsonResponse({ error: 'Forbidden: Unauthorized role for blood request decisions.' }, 403);
      }
      const { data, error } = await adminClient.rpc('process_blood_request_decision', {
        p_actor_id: actorId,
        p_actor_name: actorName,
        p_actor_role: actorRole,
        p_request_id: body.requestId,
        p_target_status: body.targetStatus,
        p_note: body.note || null,
        p_requester_email: body.requesterEmail || null,
      });
      if (error) {
        return jsonResponse({ error: error.message }, error.code === 'P0001' ? 409 : 400);
      }
      return jsonResponse(data, 200);
    }

    if (action === 'role_change') {
      if (actorRole !== 'admin') {
        await adminClient.from('audit_logs').insert({
          id: `log-${crypto.randomUUID().replace(/-/g, '')}`,
          action: 'UNAUTHORIZED_PRIVILEGE_ESCALATION_BLOCKED',
          details: `Blocked role promotion attempt by ${actorName} (${actorRole}).`,
          performer_name: actorName,
          performer_role: actorRole,
          admin_id: actorId,
          admin_name: actorName,
          entity_type: 'rbac',
          result: 'blocked_unauthorized',
        });
        return jsonResponse({ error: 'Forbidden: Team members and applicants cannot promote themselves or modify roles.' }, 403);
      }
      return jsonResponse({ ok: true }, 200);
    }

    if (action === 'retry_email') {
      if (actorRole !== 'admin') {
        return jsonResponse({ error: 'Forbidden: Only administrators can inspect or retry failed emails.' }, 403);
      }
      const { outboxId } = body;
      const { error } = await adminClient
        .from('email_outbox')
        .update({
          status: 'queued',
          delivery_status: 'queued',
          next_retry_at: new Date().toISOString(),
          locked_at: null,
          locked_by: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', outboxId);
      if (error) return jsonResponse({ error: error.message }, 400);
      return jsonResponse({ success: true, outboxId }, 200);
    }

    if (action === 'dashboard') {
      if (actorRole !== 'admin') {
        return jsonResponse({ error: 'Forbidden: Email queue and audit dashboard are restricted to administrators.' }, 403);
      }
      const [{ data: outbox }, { data: events }, { data: attempts }, { data: audits }] = await Promise.all([
        adminClient.from('email_outbox').select('*').order('created_at', { ascending: false }).limit(100),
        adminClient.from('email_events').select('*').order('created_at', { ascending: false }).limit(100),
        adminClient.from('email_delivery_attempts').select('*').order('created_at', { ascending: false }).limit(150),
        adminClient.from('audit_logs').select('*').order('timestamp', { ascending: false }).limit(150),
      ]);
      return jsonResponse({ outbox: outbox || [], events: events || [], attempts: attempts || [], audits: audits || [] }, 200);
    }

    return jsonResponse({ error: 'Unsupported workflow action.' }, 400);
  } catch (err: unknown) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Internal workflow error' }, 500);
  }
});
