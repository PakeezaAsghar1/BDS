const DEFAULT_SENDER_EMAIL = 'bdssuet@gmail.com';

function sendJson(res: any, statusCode: number, data: unknown) {
  if (typeof res?.status === 'function' && typeof res?.json === 'function') {
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function getHeader(req: any, name: string): string {
  const val = req?.headers?.[name.toLowerCase()] ?? req?.headers?.[name];
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const host = (getHeader(req, 'x-forwarded-host') || getHeader(req, 'host')).toLowerCase();
  const isVercel = Boolean(process.env.VERCEL) || host.includes('vercel.app');
  const isPublished =
    isVercel || process.env.NODE_ENV === 'production' || host.includes('ais-pre-');
  const environment = isVercel ? 'vercel' : isPublished ? 'published' : 'development';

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
    return sendJson(res, 200, {
      configured: true,
      provider: 'brevo',
      senderEmail: explicitFromEmail || DEFAULT_SENDER_EMAIL,
      environment,
    });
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
    return sendJson(res, 200, {
      configured: true,
      provider: 'smtp',
      senderEmail: explicitFromEmail || (isBrevoRelay ? DEFAULT_SENDER_EMAIL : smtpUser),
      environment,
    });
  }
  if (gmailPass) {
    return sendJson(res, 200, {
      configured: true,
      provider: 'gmail',
      senderEmail: gmailUser,
      environment,
    });
  }
  if (process.env.RESEND_API_KEY?.trim()) {
    return sendJson(res, 200, {
      configured: true,
      provider: 'resend',
      senderEmail: explicitFromEmail || DEFAULT_SENDER_EMAIL,
      environment,
    });
  }

  const senderEmail = explicitFromEmail || DEFAULT_SENDER_EMAIL;
  return sendJson(res, 200, {
    configured: false,
    provider: null,
    senderEmail,
    environment,
    reason: isVercel
      ? `BREVO_API_KEY is missing in Vercel Environment Variables. Add BREVO_API_KEY in Vercel Project Settings -> Environment Variables and redeploy to send emails from ${senderEmail}.`
      : `BREVO_API_KEY is not configured on this server to send emails from ${senderEmail}.`,
  });
}
