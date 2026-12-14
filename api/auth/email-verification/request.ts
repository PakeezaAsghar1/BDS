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
        : 'BDS Donor';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!rawEmail || !emailPattern.test(rawEmail)) {
      return res.status(400).json({ sent: false, configured: true, error: 'Please enter a valid email address.' });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const challengeToken = createOtpChallengeToken(rawEmail, code, 'email_verification');

    const emailRes = await dispatchTransactionalEmailViaProvider({
      to: rawEmail,
      recipientName,
      roleLabel: 'Registered Donor',
      subject: 'BDS UET Narowal — Verify Your Donor Email Address',
      statusTitle: 'Confirm Your Email Address',
      issuedId: code,
      idLabel: '6-Digit Email Verification Code (Valid 15 Minutes)',
      message:
        'Please confirm your donor email address to keep your Blood Donors Society (BDS), UET Narowal account active for emergency blood coordination and certificate delivery. Enter the 6-digit verification code below in your Donor Portal.',
      notes: 'If you did not register with BDS UET Narowal, you can safely ignore this email.',
      isSecurityEmail: true,
      req,
    });

    if (!emailRes.sent) {
      return res.status(emailRes.configured ? 502 : 200).json({
        sent: false,
        configured: emailRes.configured,
        provider: emailRes.provider,
        reason: emailRes.reason,
        error: emailRes.error || 'Unable to send email verification code.',
      });
    }

    return res.status(200).json({
      sent: true,
      configured: true,
      provider: emailRes.provider,
      challengeToken,
    });
  } catch (err: any) {
    console.error('Vercel email verification request error:', err);
    return res.status(500).json({ sent: false, configured: true, error: 'Failed to send email verification code.' });
  }
}
