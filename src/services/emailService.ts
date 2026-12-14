export interface TransactionalEmailPayload {
  to: string;
  subject: string;
  recipientName: string;
  roleLabel: string;
  statusTitle: string;
  issuedId?: string;
  idLabel?: string;
  message: string;
  reviewer?: string;
  notes?: string;
}

export interface EmailSendResult {
  sent: boolean;
  configured: boolean;
  networkError?: boolean;
  provider?: string;
  messageId?: string;
  reason?: string;
  error?: string;
}

export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload
): Promise<EmailSendResult> {
  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        sent: false,
        configured: Boolean(data?.configured ?? true),
        provider: data?.provider,
        reason: data?.reason,
        error: data?.error || `Email service returned HTTP ${res.status}`,
      };
    }

    return {
      sent: Boolean(data?.sent),
      configured: Boolean(data?.configured),
      provider: data?.provider,
      messageId: data?.messageId,
      reason: data?.reason,
      error: data?.error,
    };
  } catch (err: any) {
    return {
      sent: false,
      configured: true,
      networkError: true,
      error: err?.message || 'Network error while reaching email server.',
    };
  }
}

export async function requestPasswordResetCode(
  email: string,
  recipientName?: string
): Promise<{ sent: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/password-reset/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), recipientName }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.sent) {
      return {
        sent: false,
        error: data?.reason || data?.error || `Unable to dispatch reset code (HTTP ${res.status}).`,
      };
    }
    return { sent: true };
  } catch (err: any) {
    return {
      sent: false,
      error: err?.message || 'Network error while requesting password reset.',
    };
  }
}

export async function verifyPasswordResetCode(
  email: string,
  code: string
): Promise<{ verified: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/password-reset/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), code: code.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.verified) {
      return {
        verified: false,
        error: data?.error || `Verification failed (HTTP ${res.status}).`,
      };
    }
    return { verified: true };
  } catch (err: any) {
    return {
      verified: false,
      error: err?.message || 'Network error while verifying reset code.',
    };
  }
}

export async function requestDonorEmailVerificationCode(
  email: string,
  recipientName?: string
): Promise<EmailSendResult> {
  try {
    const res = await fetch('/api/auth/email-verification/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), recipientName }),
    });
    const data = await res.json().catch(() => ({}));
    return {
      sent: Boolean(data?.sent),
      configured: Boolean(data?.configured ?? true),
      provider: data?.provider,
      reason: data?.reason,
      error: data?.error || (!res.ok ? `Unable to dispatch verification code (HTTP ${res.status}).` : undefined),
    };
  } catch (err: any) {
    return {
      sent: false,
      configured: true,
      networkError: true,
      error: err?.message || 'Network error while requesting email verification.',
    };
  }
}

export async function verifyDonorEmailCode(
  email: string,
  code: string
): Promise<{ verified: boolean; error?: string }> {
  try {
    const res = await fetch('/api/auth/email-verification/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), code: code.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.verified) {
      return {
        verified: false,
        error: data?.error || `Verification failed (HTTP ${res.status}).`,
      };
    }
    return { verified: true };
  } catch (err: any) {
    return {
      verified: false,
      error: err?.message || 'Network error while verifying email code.',
    };
  }
}

