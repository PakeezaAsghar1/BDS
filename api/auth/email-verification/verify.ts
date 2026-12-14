import {
  ApiRequest,
  ApiResponse,
  applyCors,
  readJsonBody,
  verifyOtpChallengeToken,
} from '../../_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ verified: false, error: 'Method not allowed' });
  }

  const body = await readJsonBody(req);
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body?.code === 'string' ? body.code.trim() : '';
  const challengeToken = typeof body?.challengeToken === 'string' ? body.challengeToken.trim() : '';

  if (!rawEmail || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ verified: false, error: 'Enter a valid email and 6-digit verification code.' });
  }

  const check = verifyOtpChallengeToken(rawEmail, code, 'email_verification', challengeToken);
  if (!check.valid) {
    return res.status(400).json({ verified: false, error: check.error || 'Invalid verification code.' });
  }

  return res.status(200).json({ verified: true });
}
