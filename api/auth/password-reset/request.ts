import crypto from 'crypto';
import {
  ApiRequest,
  ApiResponse,
  applyCors,
  createOtpChallengeToken,
  dispatchTransactionalEmailViaProvider,
  readJsonBody,
} from '../../_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ sent: false, error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const recipientName =
      typeof body?.recipientName === 'string' && body.recipientName.trim()
        ? body.recipientName.trim()
        : 'BDS Member';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!rawEmail || !emailPattern.test(rawEmail)) {
      return res.status(400).json({ sent: false, error: 'Please enter a valid email address.' });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const challengeToken = createOtpChallengeToken(rawEmail, code, 'password_reset');

    const emailRes = await dispatchTransactionalEmailViaProvider({
      to: rawEmail,
      recipientName,
      roleLabel: 'Account Security',
      subject: 'BDS UET Narowal — Password Reset Verification Code',
      statusTitle: 'Password Reset Verification Code',
      issuedId: code,
      idLabel: '6-Digit Reset Code (Valid 15 Minutes)',
      message:
        'We received a request to reset the password for your Blood Donors Society (BDS), UET Narowal portal account. Enter the 6-digit verification code below on the reset screen to choose a new password.',
      notes: 'If you did not request this password reset, you can safely ignore this email and your password will remain unchanged.',
      isSecurityEmail: true,
      req,
    });

    if (!emailRes.sent) {
      return res.status(emailRes.configured ? 502 : 503).json({
        sent: false,
        configured: emailRes.configured,
        reason: emailRes.reason,
        error: emailRes.error || 'Unable to send password reset code.',
      });
    }

    return res.status(200).json({
      sent: true,
      provider: emailRes.provider,
      challengeToken,
    });
  } catch (err: any) {
    console.error('Vercel password reset request error:', err);
    return res.status(500).json({ sent: false, error: 'Failed to process password reset request.' });
  }
}
