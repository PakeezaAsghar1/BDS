import crypto from 'crypto';

const DEFAULT_SENDER_EMAIL = 'bdssuet@gmail.com';
const OTP_EXPIRY_MS = 15 * 60 * 1000;

function sendJson(res: any, statusCode: number, data: unknown) {
  if (typeof res?.status === 'function' && typeof res?.json === 'function') {
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req: any): Promise<any> {
  if (req?.body && typeof req.body === 'object') return req.body;
  if (typeof req?.body === 'string' && req.body.trim()) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  if (req && typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) return {};
    try { return JSON.parse(raw); } catch { return {}; }
  }
  return {};
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createChallenge(email: string, code: string): string {
  const cleanEmail = email.toLowerCase().trim();
  const codeHash = crypto.createHash('sha256').update(`${cleanEmail}::${code}`).digest('hex');
  const encoded = Buffer.from(
    JSON.stringify({ e: cleanEmail, p: 'email_verification', h: codeHash, x: Date.now() + OTP_EXPIRY_MS }),
    'utf8'
  ).toString('base64url');
  const secret =
    process.env.OTP_SECRET?.trim() ||
    process.env.BREVO_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    'bds-uet-narowal-otp-hmac-key';
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { sent: false, error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const recipientName =
      typeof body?.recipientName === 'string' && body.recipientName.trim()
        ? body.recipientName.trim()
        : 'BDS Donor';

    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return sendJson(res, 400, { sent: false, configured: true, error: 'Please enter a valid email address.' });
    }

    const brevoKey = process.env.BREVO_API_KEY?.trim();
    const senderEmail =
      process.env.EMAIL_FROM?.match(/<([^>]+)>/)?.[1]?.trim() || DEFAULT_SENDER_EMAIL;

    if (!brevoKey) {
      return sendJson(res, 200, {
        sent: false,
        configured: false,
        reason: `BREVO_API_KEY is missing in Vercel Environment Variables.`,
        error: `BREVO_API_KEY is missing in Vercel Environment Variables.`,
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const challengeToken = createChallenge(rawEmail, code);
    const safeName = escapeHtml(recipientName);
    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8fafc; padding:24px; color:#0f172a;">
        <div style="max-width:560px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:16px; overflow:hidden;">
          <div style="background:#9e161c; padding:20px 24px; color:#ffffff;">
            <div style="font-size:11px; font-weight:700; letter-spacing:1px; text-transform:uppercase; opacity:0.9;">Blood Donors Society • UET Narowal</div>
            <h1 style="margin:6px 0 0; font-size:18px; font-weight:800;">Confirm Your Email Address</h1>
          </div>
          <div style="padding:24px; font-size:14px; line-height:1.6; color:#334155;">
            <p style="margin-top:0;">Dear <strong style="color:#0f172a;">${safeName}</strong> (Registered Donor),</p>
            <p>Please confirm your donor email address to keep your Blood Donors Society (BDS), UET Narowal account active for emergency blood coordination and certificate delivery. Enter the 6-digit verification code below in your Donor Portal.</p>
            <div style="margin:18px 0; padding:14px 16px; background:#fef2f2; border:1px solid #fecaca; border-radius:12px;">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#991b1b; letter-spacing:0.5px;">6-Digit Email Verification Code (Valid 15 Minutes)</div>
              <div style="margin-top:4px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:22px; letter-spacing:4px; font-weight:800; color:#b4232c;">${code}</div>
            </div>
            <p style="font-size:12px; color:#475569; margin-top:4px;"><strong>Security Note:</strong> If you did not register with BDS UET Narowal, you can safely ignore this email.</p>
          </div>
        </div>
      </div>
    `;

    const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': brevoKey,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: 'BDS UET Narowal', email: senderEmail },
        to: [{ email: rawEmail, name: recipientName }],
        subject: 'BDS UET Narowal — Verify Your Donor Email Address',
        htmlContent: htmlBody,
        textContent: `BDS UET Narowal Donor Email Verification Code: ${code} (valid 15 minutes).`,
      }),
    });

    const brevoData: any = await brevoRes.json().catch(() => ({}));
    if (!brevoRes.ok) {
      return sendJson(res, 502, {
        sent: false,
        configured: true,
        provider: 'brevo',
        error: brevoData?.message || 'Unable to send email verification code.',
      });
    }

    return sendJson(res, 200, { sent: true, configured: true, provider: 'brevo', challengeToken });
  } catch (err: any) {
    return sendJson(res, 500, { sent: false, configured: true, error: err?.message || 'Failed to send email verification code.' });
  }
}
