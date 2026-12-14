import crypto from 'crypto';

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

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { verified: false, error: 'Method not allowed' });
  }

  const body = await readJsonBody(req);
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const token = typeof body?.challengeToken === 'string' ? body.challengeToken.trim() : '';

  if (!rawEmail || !/^\d{6}$/.test(code)) {
    return sendJson(res, 400, { verified: false, error: 'Enter a valid email and 6-digit verification code.' });
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return sendJson(res, 400, { verified: false, error: 'Verification session expired. Click Resend Code.' });
  }
  const [encoded, sig] = parts;
  const secret =
    process.env.OTP_SECRET?.trim() ||
    process.env.BREVO_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    'bds-uet-narowal-otp-hmac-key';
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return sendJson(res, 400, { verified: false, error: 'Invalid verification session. Click Resend Code.' });
  }

  let parsed: any = {};
  try {
    parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return sendJson(res, 400, { verified: false, error: 'Invalid verification token. Click Resend Code.' });
  }

  if (parsed.e !== rawEmail || parsed.p !== 'email_verification') {
    return sendJson(res, 400, { verified: false, error: 'Code does not match this email address.' });
  }
  if (!parsed.x || Date.now() > parsed.x) {
    return sendJson(res, 400, { verified: false, error: 'Verification code has expired. Click Resend Code.' });
  }

  const providedHash = Buffer.from(
    crypto.createHash('sha256').update(`${rawEmail}::${code}`).digest('hex'),
    'hex'
  );
  const expectedHash = Buffer.from(String(parsed.h || ''), 'hex');
  if (providedHash.length !== expectedHash.length || !crypto.timingSafeEqual(providedHash, expectedHash)) {
    return sendJson(res, 400, { verified: false, error: 'Invalid verification code.' });
  }

  return sendJson(res, 200, { verified: true });
}
