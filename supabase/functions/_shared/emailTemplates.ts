// Shared Edge Function email templates + PII sanitizer (kept strictly in sync with /server/emailTemplates.ts)

export type EmailCategory = 'team' | 'donor' | 'recipient' | 'admin' | 'system';

const FORBIDDEN_MEDICAL_KEYS = new Set([
  'hasdiseases',
  'has_diseases',
  'diseasedetails',
  'disease_details',
  'casedescription',
  'case_description',
  'medicalhistory',
  'medical_history',
  'medicalnotes',
  'medical_notes',
  'diagnosis',
  'symptoms',
  'cnic',
  'authorcnicorroll',
  'hemoglobin',
  'hiv',
  'hepatitis',
]);

export function sanitizeEmailPayload(raw: Record<string, unknown> | undefined | null): Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return {};
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (FORBIDDEN_MEDICAL_KEYS.has(key.toLowerCase().trim())) continue;
    if (typeof value === 'string') {
      cleaned[key] = value.replace(/\b\d{5}-\d{7}-\d\b/g, '[REDACTED]').trim();
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      cleaned[key] = sanitizeEmailPayload(value as Record<string, unknown>);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function escapeHtml(input: unknown): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateEdgeEmailGuard(eventType: string, payload: Record<string, unknown>): void {
  const appStatus = String(payload.applicationStatus || '');
  if (eventType === 'team.application_approved' && (appStatus === 'Rejected' || appStatus === 'Unverified')) {
    throw new Error('Blocked approval email for a rejected or unverified team application.');
  }
  if (eventType === 'team.invitation_sent' && appStatus !== 'Verified') {
    throw new Error('Blocked team invitation for an unapproved applicant.');
  }
}

export function renderEdgeEmail(
  eventType: string,
  rawPayload: Record<string, unknown>,
  appBaseUrl = 'https://bdsuet.org'
): { subject: string; html: string; text: string } {
  validateEdgeEmailGuard(eventType, rawPayload);
  const payload = sanitizeEmailPayload(rawPayload);

  const recipientName = String(payload.recipientName || payload.name || 'BDS Member');
  const issuedId = String(
    payload.membershipId ||
      payload.donorId ||
      payload.requestId ||
      payload.applicationId ||
      payload.registrationCode ||
      payload.issuedId ||
      ''
  );
  const headline = String(payload.statusTitle || eventType.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()));
  const subject = String(
    payload.customSubject || `BDS UET Narowal — ${headline}${issuedId ? ` (${issuedId})` : ''}`
  );
  const message = String(
    payload.message || `Hello ${recipientName}, your BDS UET Narowal notification status has been updated.`
  );
  const reviewer = String(payload.reviewerName || payload.reviewer || '');
  const notes = String(payload.notes || payload.remarks || '');
  const ctaUrl = `${appBaseUrl.replace(/\/$/, '')}${String(payload.ctaPath || '/')}`;
  const ctaLabel = String(payload.ctaLabel || 'Open BDS Portal');

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#c62828;padding:22px 28px;color:#ffffff;">
              <div style="font-size:11px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#fecaca;">Blood Donors Society &bull; UET Narowal</div>
              <h1 style="margin:8px 0 0;font-size:20px;font-weight:800;color:#ffffff;">${escapeHtml(headline)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px;font-size:14px;line-height:1.65;color:#334155;">
              <p style="margin:0 0 14px;">Dear <strong>${escapeHtml(recipientName)}</strong>,</p>
              <p style="margin:0 0 16px;">${escapeHtml(message)}</p>
              ${
                issuedId
                  ? `<div style="margin:18px 0;padding:14px 18px;background:#fef2f2;border:1px solid #fecaca;border-left:4px solid #c62828;border-radius:10px;">
                      <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#991b1b;">Reference / Membership ID</div>
                      <div style="margin-top:4px;font-family:ui-monospace,monospace;font-size:20px;font-weight:900;color:#b4232c;">${escapeHtml(issuedId)}</div>
                    </div>`
                  : ''
              }
              ${reviewer ? `<p style="font-size:12px;color:#475569;"><strong>Processed By:</strong> ${escapeHtml(reviewer)}</p>` : ''}
              ${notes ? `<p style="font-size:12px;color:#475569;"><strong>Remarks:</strong> ${escapeHtml(notes)}</p>` : ''}
              <div style="margin:22px 0 8px;">
                <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;background:#c62828;color:#ffffff;font-size:13px;font-weight:800;text-decoration:none;padding:12px 22px;border-radius:10px;">${escapeHtml(ctaLabel)}</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
              Blood Donors Society (BDS), UET Narowal &bull; bdssuet@gmail.com
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `${headline}\n\nDear ${recipientName},\n\n${message}\n${issuedId ? `Reference ID: ${issuedId}\n` : ''}\n${ctaLabel}: ${ctaUrl}\n\n— BDS UET Narowal (bdssuet@gmail.com)`;
  return { subject, html, text };
}
