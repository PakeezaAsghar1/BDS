import {
  ApiRequest,
  ApiResponse,
  applyCors,
  dispatchTransactionalEmailViaProvider,
  readJsonBody,
} from './_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ sent: false, error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const {
      to,
      subject,
      recipientName,
      roleLabel,
      statusTitle,
      issuedId,
      idLabel,
      message,
      reviewer,
      notes,
    } = body || {};

    const toEmail = typeof to === 'string' ? to.trim() : '';
    const emailSubject = typeof subject === 'string' ? subject.trim() : '';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!toEmail || !emailPattern.test(toEmail)) {
      return res.status(400).json({ sent: false, error: 'Valid recipient email address is required.' });
    }
    if (!emailSubject) {
      return res.status(400).json({ sent: false, error: 'Email subject is required.' });
    }

    const result = await dispatchTransactionalEmailViaProvider({
      to: toEmail,
      subject: emailSubject,
      recipientName,
      roleLabel,
      statusTitle,
      issuedId,
      idLabel,
      message: String(message || ''),
      reviewer,
      notes,
      req,
    });

    if (!result.configured) {
      return res.status(200).json(result);
    }

    if (!result.sent) {
      return res.status(502).json(result);
    }

    return res.status(200).json(result);
  } catch (err: any) {
    console.error('Vercel /api/send-email error:', err);
    return res.status(502).json({
      sent: false,
      configured: true,
      error: err?.message || 'Failed to send email.',
    });
  }
}
