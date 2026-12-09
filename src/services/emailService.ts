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
        configured: Boolean(data?.configured),
        provider: data?.provider,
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
      configured: false,
      error: err?.message || 'Network error while reaching email server.',
    };
  }
}
