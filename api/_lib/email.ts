import crypto from 'crypto';
import nodemailer from 'nodemailer';

export interface ApiRequest {
  method?: string;
  body?: any;
  headers?: Record<string, string | string[] | undefined>;
  query?: Record<string, string | string[] | undefined>;
  [Symbol.asyncIterator]?: () => AsyncIterableIterator<Buffer | string>;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: any) => void;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

export const DEFAULT_SENDER_EMAIL = 'bdssuet@gmail.com';

export function applyCors(req: ApiRequest, res: ApiResponse): boolean {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

export async function readJsonBody(req: ApiRequest): Promise<any> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req as AsyncIterable<Buffer | string>) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) return {};
    try {
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }
  return {};
}

export function getHeader(req: ApiRequest, name: string): string {
  const val = req.headers?.[name.toLowerCase()] ?? req.headers?.[name];
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getEmailProviderConfig(req?: ApiRequest): {
  configured: boolean;
  provider: 'gmail' | 'brevo' | 'smtp' | 'resend' | null;
  senderEmail: string;
  environment: 'vercel' | 'published' | 'development';
  reason?: string;
} {
  const host = (getHeader(req || {}, 'x-forwarded-host') || getHeader(req || {}, 'host')).toLowerCase();
  const isVercel = Boolean(process.env.VERCEL) || host.includes('vercel.app');
  const isPublished =
    isVercel || process.env.NODE_ENV === 'production' || host.includes('ais-pre-');
  const environment: 'vercel' | 'published' | 'development' = isVercel
    ? 'vercel'
    : isPublished
    ? 'published'
    : 'development';

  const explicitFromEmail =
    process.env.EMAIL_FROM?.match(/<([^>]+)>/)?.[1]?.trim() ||
    (process.env.EMAIL_FROM?.includes('@') && !process.env.EMAIL_FROM?.includes('<')
      ? process.env.EMAIL_FROM.trim()
      : '');
  const gmailUser =
    process.env.GMAIL_USER?.trim() ||
    process.env.SMTP_USER?.trim() ||
    DEFAULT_SENDER_EMAIL;
  const gmailPass =
    process.env.GMAIL_APP_PASSWORD?.trim() ||
    (!process.env.SMTP_HOST?.trim() ? process.env.SMTP_PASS?.trim() : '');

  if (process.env.BREVO_API_KEY?.trim()) {
    return {
      configured: true,
      provider: 'brevo',
      senderEmail: explicitFromEmail || DEFAULT_SENDER_EMAIL,
      environment,
    };
  }
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    const smtpUser = process.env.SMTP_USER.trim();
    const isBrevoRelay =
      smtpUser.toLowerCase().endsWith('@smtp-brevo.com') ||
      process.env.SMTP_HOST.trim().toLowerCase().includes('brevo.com');
    const smtpSender =
      explicitFromEmail || (isBrevoRelay ? DEFAULT_SENDER_EMAIL : smtpUser);
    return { configured: true, provider: 'smtp', senderEmail: smtpSender, environment };
  }
  if (gmailPass) {
    return { configured: true, provider: 'gmail', senderEmail: gmailUser, environment };
  }
  if (process.env.RESEND_API_KEY?.trim()) {
    return {
      configured: true,
      provider: 'resend',
      senderEmail: explicitFromEmail || DEFAULT_SENDER_EMAIL,
      environment,
    };
  }

  const senderEmail = explicitFromEmail || DEFAULT_SENDER_EMAIL;
  const reason = isVercel
    ? `BREVO_API_KEY is missing in Vercel Environment Variables. Add BREVO_API_KEY in Vercel Dashboard -> Project Settings -> Environment Variables and redeploy to send emails from ${senderEmail}.`
    : isPublished
    ? `BREVO_API_KEY is not present on this Shared/Published app URL. Add BREVO_API_KEY to the deployment environment variables to send emails from ${senderEmail}.`
    : `Add BREVO_API_KEY (or GMAIL_APP_PASSWORD) in AI Studio Secrets to send emails from ${senderEmail}.`;

  return {
    configured: false,
    provider: null,
    senderEmail,
    environment,
    reason,
  };
}

export async function dispatchTransactionalEmailViaProvider(params: {
  to: string;
  subject: string;
  recipientName?: string;
  roleLabel?: string;
  statusTitle?: string;
  issuedId?: string;
  idLabel?: string;
  message: string;
  reviewer?: string;
  notes?: string;
  isSecurityEmail?: boolean;
  req?: ApiRequest;
}): Promise<{
  sent: boolean;
  configured: boolean;
  provider?: string;
  messageId?: string;
  reason?: string;
  error?: string;
}> {
  const { configured, provider, senderEmail, reason } = getEmailProviderConfig(params.req);
  if (!configured || !provider) {
    return {
      sent: false,
      configured: false,
      reason,
      error: reason,
    };
  }

  const safeName = escapeHtml(String(params.recipientName || 'Member'));
  const safeRole = escapeHtml(String(params.roleLabel || 'BDS Member'));
  const safeStatusTitle = escapeHtml(String(params.statusTitle || params.subject));
  const safeMessage = escapeHtml(String(params.message || ''));
  const safeIssuedId =
    typeof params.issuedId === 'string' && params.issuedId.trim()
      ? escapeHtml(params.issuedId.trim())
      : '';
  const safeIdLabel = escapeHtml(String(params.idLabel || 'Issued ID'));
  const safeReviewer =
    typeof params.reviewer === 'string' && params.reviewer.trim()
      ? escapeHtml(params.reviewer.trim())
      : '';
  const safeNotes =
    typeof params.notes === 'string' && params.notes.trim()
      ? escapeHtml(params.notes.trim())
      : '';

  const textLines = [
    `Blood Donors Society (BDS) — UET Narowal`,
    ``,
    `Dear ${params.recipientName || 'Member'},`,
    ``,
    String(params.message || ''),
    safeIssuedId ? `\n${params.idLabel || 'Issued ID'}: ${params.issuedId}` : '',
    params.reviewer ? `Reviewed by: ${params.reviewer}` : '',
    params.notes ? `Notes: ${params.notes}` : '',
    safeIssuedId && !params.isSecurityEmail
      ? `\nYou can sign in using your registered email, password, and your ${params.idLabel || 'Issued ID'}.`
      : '',
    ``,
    `— Blood Donors Society, UET Narowal (${senderEmail})`,
  ]
    .filter(Boolean)
    .join('\n');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8fafc; padding:24px; color:#0f172a;">
      <div style="max-width:560px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden;">
        <div style="background:#9e161c; padding:20px 24px; color:#ffffff;">
          <div style="font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; opacity:0.9;">Blood Donors Society • UET Narowal</div>
          <h1 style="margin:6px 0 0; font-size:18px; font-weight:800;">${safeStatusTitle}</h1>
        </div>
        <div style="padding:24px; font-size:14px; line-height:1.6; color:#334155;">
          <p style="margin-top:0;">Dear <strong style="color:#0f172a;">${safeName}</strong> (${safeRole}),</p>
          <p>${safeMessage}</p>
          ${
            safeIssuedId
              ? `<div style="margin:18px 0; padding:14px 16px; background:#fef2f2; border:1px solid #fecaca; border-radius:12px;">
                  <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#991b1b; letter-spacing:0.5px;">${safeIdLabel}</div>
                  <div style="margin-top:4px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:${params.isSecurityEmail ? '22px; letter-spacing:4px' : '18px'}; font-weight:800; color:#b4232c;">${safeIssuedId}</div>
                </div>`
              : ''
          }
          ${safeReviewer ? `<p style="font-size:12px; color:#475569; margin-bottom:4px;"><strong>Verified / Updated by:</strong> ${safeReviewer}</p>` : ''}
          ${safeNotes ? `<p style="font-size:12px; color:#475569; margin-top:4px;"><strong>${params.isSecurityEmail ? 'Security Note:' : 'Remarks:'}</strong> ${safeNotes}</p>` : ''}
          <hr style="border:none; border-top:1px solid #e2e8f0; margin:20px 0;" />
          <p style="font-size:12px; color:#64748b; margin-bottom:0;">This is an automated ${params.isSecurityEmail ? 'security ' : 'notification '}email from Blood Donors Society (BDS), UET Narowal (${escapeHtml(senderEmail)}).</p>
        </div>
      </div>
    </div>
  `;

  const fromAddress =
    process.env.EMAIL_FROM?.trim() || `BDS UET Narowal <${senderEmail}>`;

  if (provider === 'brevo') {
    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY!.trim(),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'BDS UET Narowal', email: senderEmail },
        to: [{ email: params.to, name: String(params.recipientName || 'Member') }],
        subject: params.subject,
        htmlContent: htmlBody,
        textContent: textLines,
      }),
    });
    const brevoData: any = await brevoRes.json().catch(() => ({}));
    if (!brevoRes.ok) {
      return {
        sent: false,
        configured: true,
        provider: 'brevo',
        error: brevoData?.message || 'Brevo API rejected the email request.',
      };
    }
    return {
      sent: true,
      configured: true,
      provider: 'brevo',
      messageId: brevoData?.messageId,
    };
  }

  if (provider === 'resend') {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [params.to],
        subject: params.subject,
        html: htmlBody,
        text: textLines,
      }),
    });
    const resendData: any = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      return {
        sent: false,
        configured: true,
        provider: 'resend',
        error: resendData?.message || 'Resend API rejected the email request.',
      };
    }
    return {
      sent: true,
      configured: true,
      provider: 'resend',
      messageId: resendData?.id,
    };
  }

  const transporter =
    provider === 'gmail'
      ? nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: senderEmail,
            pass: (
              process.env.GMAIL_APP_PASSWORD?.trim() ||
              process.env.SMTP_PASS?.trim()
            )!,
          },
        })
      : nodemailer.createTransport({
          host: process.env.SMTP_HOST!.trim(),
          port: parseInt(process.env.SMTP_PORT || '587', 10) || 587,
          secure:
            process.env.SMTP_SECURE === 'true' ||
            (parseInt(process.env.SMTP_PORT || '587', 10) || 587) === 465,
          auth: {
            user: process.env.SMTP_USER!.trim(),
            pass: process.env.SMTP_PASS!.trim(),
          },
        });

  const info = await transporter.sendMail({
    from: fromAddress,
    to: params.to,
    subject: params.subject,
    text: textLines,
    html: htmlBody,
  });

  return {
    sent: true,
    configured: true,
    provider,
    messageId: info.messageId,
  };
}

export const OTP_EXPIRY_MS = 15 * 60 * 1000;

function getOtpSigningSecret(): string {
  return (
    process.env.OTP_SECRET?.trim() ||
    process.env.BREVO_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    'bds-uet-narowal-otp-hmac-key'
  );
}

export function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHash('sha256')
    .update(`${email.toLowerCase().trim()}::${code.trim()}`)
    .digest('hex');
}

export function createOtpChallengeToken(
  email: string,
  code: string,
  purpose: 'password_reset' | 'email_verification'
): string {
  const cleanEmail = email.toLowerCase().trim();
  const payload = {
    e: cleanEmail,
    p: purpose,
    h: hashOtpCode(cleanEmail, code),
    x: Date.now() + OTP_EXPIRY_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getOtpSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyOtpChallengeToken(
  email: string,
  code: string,
  purpose: 'password_reset' | 'email_verification',
  token: string
): { valid: boolean; error?: string } {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Verification challenge expired or missing. Request a new code.' };
  }
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getOtpSigningSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, error: 'Invalid verification session. Request a new code.' };
  }

  let parsed: { e?: string; p?: string; h?: string; x?: number };
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return { valid: false, error: 'Malformed verification token. Request a new code.' };
  }

  const cleanEmail = email.toLowerCase().trim();
  if (parsed.e !== cleanEmail || parsed.p !== purpose) {
    return { valid: false, error: 'Verification code does not match this email address.' };
  }
  if (!parsed.x || Date.now() > parsed.x) {
    return { valid: false, error: 'Verification code has expired. Please request a new code.' };
  }

  const providedHash = Buffer.from(hashOtpCode(cleanEmail, code), 'hex');
  const expectedHash = Buffer.from(String(parsed.h || ''), 'hex');
  if (
    providedHash.length !== expectedHash.length ||
    !crypto.timingSafeEqual(providedHash, expectedHash)
  ) {
    return { valid: false, error: 'Invalid verification code.' };
  }
  return { valid: true };
}
