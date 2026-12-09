
-- 10. ATOMIC DONOR VERIFICATION DECISION RPC
CREATE OR REPLACE FUNCTION public.process_donor_verification_decision(
  p_actor_id TEXT,
  p_actor_name TEXT,
  p_actor_role TEXT,
  p_donor_id TEXT,
  p_target_status TEXT, -- 'Verified' | 'Rejected' | 'Unverified' | 'Pending'
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_donor RECORD;
  v_prev_status TEXT;
  v_assigned_donor_id TEXT;
  v_max_num INTEGER;
  v_event_type TEXT;
  v_idem_key TEXT;
  v_enqueue_res RECORD;
BEGIN
  -- Donors cannot verify their own accounts
  IF p_actor_role NOT IN ('admin', 'coordinator') THEN
    INSERT INTO public.audit_logs (
      id, action, details, performer_name, performer_role, target_id,
      admin_id, admin_name, entity_type, previous_status, new_status, result, failure_reason
    ) VALUES (
      'log-' || REPLACE(gen_random_uuid()::text, '-', ''),
      'UNAUTHORIZED_DONOR_VERIFY_BLOCKED',
      'Unauthorized donor verification attempt by role ' || p_actor_role,
      p_actor_name, p_actor_role, p_donor_id,
      p_actor_id, p_actor_name, 'donor_verification', NULL, p_target_status, 'blocked_unauthorized',
      'Donors and guests cannot verify donor accounts.'
    );
    RAISE EXCEPTION 'Forbidden: Only authorized admins or coordinators can verify donor profiles.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_donor FROM public.donors WHERE id = p_donor_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Donor profile not found: %', p_donor_id;
  END IF;

  IF v_donor.user_id = p_actor_id THEN
    RAISE EXCEPTION 'Forbidden: Self-verification of own donor profile is not permitted.' USING ERRCODE = '42501';
  END IF;

  v_prev_status := COALESCE(v_donor.verification_status, 'Pending');

  IF v_prev_status = p_target_status THEN
    INSERT INTO public.audit_logs (
      id, action, details, performer_name, performer_role, target_id,
      admin_id, admin_name, entity_type, previous_status, new_status, result, failure_reason, is_duplicate_attempt
    ) VALUES (
      'log-' || REPLACE(gen_random_uuid()::text, '-', ''),
      'DUPLICATE_DONOR_DECISION_BLOCKED',
      'Duplicate donor verification blocked for ' || v_donor.name,
      p_actor_name, p_actor_role, p_donor_id,
      p_actor_id, p_actor_name, 'donor_verification', v_prev_status, p_target_status, 'blocked_duplicate',
      'Donor is already ' || v_prev_status || '.', true
    );
    RAISE EXCEPTION 'Duplicate transition blocked: Donor is already %.', v_prev_status USING ERRCODE = '23505';
  END IF;

  IF p_target_status = 'Verified' THEN
    IF v_donor.donor_id IS NOT NULL AND TRIM(v_donor.donor_id) <> '' AND v_donor.donor_id <> 'PENDING' THEN
      v_assigned_donor_id := UPPER(TRIM(v_donor.donor_id));
    ELSE
      SELECT COALESCE(MAX(NULLIF(REGEXP_REPLACE(donor_id, '^BDS-D-', ''), '')::INTEGER), 0)
      INTO v_max_num
      FROM public.donors
      WHERE donor_id ~ '^BDS-D-[0-9]+$';
      v_assigned_donor_id := 'BDS-D-' || LPAD((v_max_num + 1)::TEXT, 4, '0');
    END IF;
  ELSE
    v_assigned_donor_id := v_donor.donor_id;
  END IF;

  UPDATE public.donors
  SET verification_status = p_target_status,
      donor_id = v_assigned_donor_id,
      notes = COALESCE(p_notes, notes),
      updated_at = NOW()
  WHERE id = p_donor_id;

  IF v_donor.email IS NOT NULL AND TRIM(v_donor.email) <> '' THEN
    UPDATE public.donor_users
    SET verification_status = p_target_status,
        donor_id = v_assigned_donor_id,
        donor_profile_id = p_donor_id,
        updated_at = NOW()
    WHERE LOWER(email) = LOWER(v_donor.email) OR id = v_donor.user_id;
  END IF;

  INSERT INTO public.audit_logs (
    id, action, details, performer_name, performer_role, target_id,
    admin_id, admin_name, entity_type, previous_status, new_status, result, is_duplicate_attempt
  ) VALUES (
    'log-' || REPLACE(gen_random_uuid()::text, '-', ''),
    CASE WHEN p_target_status = 'Verified' THEN 'DONOR_VERIFIED' ELSE 'DONOR_' || UPPER(p_target_status) END,
    'Donor ' || v_donor.name || ' transitioned from ' || v_prev_status || ' to ' || p_target_status,
    p_actor_name, p_actor_role, p_donor_id,
    p_actor_id, p_actor_name, 'donor_verification', v_prev_status, p_target_status, 'success', false
  );

  IF v_donor.email IS NOT NULL AND TRIM(v_donor.email) <> '' THEN
    v_event_type := CASE
      WHEN p_target_status = 'Verified' THEN 'donor.approved'
      WHEN p_target_status = 'Rejected' THEN 'donor.rejected'
      WHEN p_target_status = 'Pending' THEN 'donor.verification_pending'
      ELSE 'donor.status_changed'
    END;
    v_idem_key := v_event_type || ':' || p_donor_id || ':' || v_prev_status || '->' || p_target_status;

    SELECT * INTO v_enqueue_res
    FROM public.enqueue_email_event(
      v_event_type,
      'donor',
      v_donor.user_id,
      v_donor.email,
      p_donor_id,
      v_idem_key,
      jsonb_build_object(
        'recipientName', v_donor.name,
        'donorId', COALESCE(v_assigned_donor_id, p_donor_id),
        'bloodGroup', v_donor.blood_group,
        'status', p_target_status,
        'reviewerName', p_actor_name,
        'notes', COALESCE(p_notes, '')
      ),
      true
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'donorId', p_donor_id,
    'assignedDonorCode', v_assigned_donor_id,
    'previousStatus', v_prev_status,
    'newStatus', p_target_status
  );
END;
$$;

-- 11. ATOMIC BLOOD REQUEST WORKFLOW DECISION RPC
CREATE OR REPLACE FUNCTION public.process_blood_request_decision(
  p_actor_id TEXT,
  p_actor_name TEXT,
  p_actor_role TEXT,
  p_request_id TEXT,
  p_target_status TEXT,
  p_note TEXT DEFAULT NULL,
  p_requester_email TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req RECORD;
  v_prev_status TEXT;
  v_event_type TEXT;
  v_idem_key TEXT;
BEGIN
  IF p_actor_role NOT IN ('admin', 'coordinator') THEN
    RAISE EXCEPTION 'Forbidden: Only authorized admins or coordinators can update blood request decisions.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_req FROM public.blood_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Blood request not found: %', p_request_id;
  END IF;

  v_prev_status := COALESCE(v_req.status, 'Submitted');
  IF v_prev_status = 'Completed' AND p_target_status = 'Cancelled' THEN
    RAISE EXCEPTION 'Invalid state transition: Cannot cancel an already completed request.' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.blood_requests
  SET status = p_target_status,
      updated_at = NOW()
  WHERE id = p_request_id;

  INSERT INTO public.audit_logs (
    id, action, details, performer_name, performer_role, target_id,
    admin_id, admin_name, entity_type, previous_status, new_status, result
  ) VALUES (
    'log-' || REPLACE(gen_random_uuid()::text, '-', ''),
    'BLOOD_REQUEST_STATUS_UPDATED',
    'Request ' || v_req.request_code || ' transitioned from ' || v_prev_status || ' to ' || p_target_status,
    p_actor_name, p_actor_role, p_request_id,
    p_actor_id, p_actor_name, 'blood_request', v_prev_status, p_target_status, 'success'
  );

  IF p_requester_email IS NOT NULL AND TRIM(p_requester_email) <> '' THEN
    v_event_type := CASE
      WHEN p_target_status = 'Completed' THEN 'recipient.request_fulfilled'
      WHEN p_target_status = 'Cancelled' THEN 'recipient.request_cancelled'
      WHEN p_target_status = 'Donor Found' THEN 'recipient.request_matched'
      ELSE 'recipient.request_status_changed'
    END;
    v_idem_key := v_event_type || ':' || p_request_id || ':' || v_prev_status || '->' || p_target_status;

    PERFORM public.enqueue_email_event(
      v_event_type,
      'recipient',
      v_req.requester_id,
      p_requester_email,
      p_request_id,
      v_idem_key,
      jsonb_build_object(
        'recipientName', v_req.requester_name,
        'requestId', v_req.request_code,
        'bloodGroup', v_req.blood_group,
        'hospitalName', v_req.hospital_name,
        'status', p_target_status,
        'notes', COALESCE(p_note, '')
      ),
      true
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'requestId', p_request_id,
    'previousStatus', v_prev_status,
    'newStatus', p_target_status
  );
END;
$$;
