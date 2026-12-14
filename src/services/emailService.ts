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
  backendUnavailable?: boolean;
  provider?: string;
  messageId?: string;
  reason?: string;
  error?: string;
}

const API_BASE = ((import.meta as any).env?.VITE_API_BASE_URL || '').replace(/\/+$/, '');
const apiUrl = (path: string) => `${API_BASE}${path}`;

const STATIC_BACKEND_404_MESSAGE =
  'Email server endpoint (/api/send-email) returned HTTP 404 because this Shared/Static URL is serving frontend files without the Node backend. Open the Development Preview URL or run the full-stack server (npm start) with BREVO_API_KEY.';

export async function sendTransactionalEmail(
  payload: TransactionalEmailPayload
): Promise<EmailSendResult> {
  try {
    const res = await fetch(apiUrl('/api/send-email'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (res.status === 404) {
      return {
        sent: false,
        configured: false,
        backendUnavailable: true,
        reason: STATIC_BACKEND_404_MESSAGE,
        error: STATIC_BACKEND_404_MESSAGE,
      };
    }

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

const passwordResetChallengeTokens = new Map<string, string>();
const emailVerificationChallengeTokens = new Map<string, string>();

export async function requestPasswordResetCode(
  email: string,
  recipientName?: string
): Promise<{ sent: boolean; error?: string }> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const res = await fetch(apiUrl('/api/auth/password-reset/request'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, recipientName }),
    });
    if (res.status === 404) {
      return { sent: false, error: STATIC_BACKEND_404_MESSAGE };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.sent) {
      return {
        sent: false,
        error: data?.reason || data?.error || `Unable to dispatch reset code (HTTP ${res.status}).`,
      };
    }
    if (typeof data?.challengeToken === 'string' && data.challengeToken) {
      passwordResetChallengeTokens.set(cleanEmail, data.challengeToken);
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
    const cleanEmail = email.trim().toLowerCase();
    const challengeToken = passwordResetChallengeTokens.get(cleanEmail);
    const res = await fetch(apiUrl('/api/auth/password-reset/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        code: code.trim(),
        ...(challengeToken ? { challengeToken } : {}),
      }),
    });
    if (res.status === 404) {
      return { verified: false, error: STATIC_BACKEND_404_MESSAGE };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.verified) {
      return {
        verified: false,
        error: data?.error || `Verification failed (HTTP ${res.status}).`,
      };
    }
    passwordResetChallengeTokens.delete(cleanEmail);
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
    const cleanEmail = email.trim().toLowerCase();
    const res = await fetch(apiUrl('/api/auth/email-verification/request'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, recipientName }),
    });
    if (res.status === 404) {
      return {
        sent: false,
        configured: false,
        backendUnavailable: true,
        reason: STATIC_BACKEND_404_MESSAGE,
        error: STATIC_BACKEND_404_MESSAGE,
      };
    }
    const data = await res.json().catch(() => ({}));
    if (typeof data?.challengeToken === 'string' && data.challengeToken) {
      emailVerificationChallengeTokens.set(cleanEmail, data.challengeToken);
    }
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
    const cleanEmail = email.trim().toLowerCase();
    const challengeToken = emailVerificationChallengeTokens.get(cleanEmail);
    const res = await fetch(apiUrl('/api/auth/email-verification/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        code: code.trim(),
        ...(challengeToken ? { challengeToken } : {}),
      }),
    });
    if (res.status === 404) {
      return { verified: false, error: STATIC_BACKEND_404_MESSAGE };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.verified) {
      return {
        verified: false,
        error: data?.error || `Verification failed (HTTP ${res.status}).`,
      };
    }
    emailVerificationChallengeTokens.delete(cleanEmail);
    return { verified: true };
  } catch (err: any) {
    return {
      verified: false,
      error: err?.message || 'Network error while verifying email code.',
    };
  }
}

