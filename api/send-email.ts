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

async function readJsonBody(req: any): Promise<any> {
  if (req?.body && typeof req.body === 'object') return req.body;
  if (typeof req?.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  if (req && typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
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

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
      return sendJson(res, 400, { sent: false, error: 'Valid recipient email address is required.' });
    }
    if (!emailSubject) {
      return sendJson(res, 400, { sent: false, error: 'Email subject is required.' });
    }

    const host = (getHeader(req, 'x-forwarded-host') || getHeader(req, 'host')).toLowerCase();
    const isVercel = Boolean(process.env.VERCEL) || host.includes('vercel.app');
    const explicitFromEmail =
      process.env.EMAIL_FROM?.match(/<([^>]+)>/)?.[1]?.trim() ||
      (process.env.EMAIL_FROM?.includes('@') && !process.env.EMAIL_FROM?.includes('<')
        ? process.env.EMAIL_FROM.trim()
        : '');
    const senderEmail = explicitFromEmail || DEFAULT_SENDER_EMAIL;

    const brevoKey = process.env.BREVO_API_KEY?.trim();
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const gmailUser = process.env.GMAIL_USER?.trim() || smtpUser || DEFAULT_SENDER_EMAIL;
    const gmailPass = process.env.GMAIL_APP_PASSWORD?.trim() || (!smtpHost ? smtpPass : '');

    if (!brevoKey && !resendKey && !(smtpHost && smtpUser && smtpPass) && !gmailPass) {
      return sendJson(res, 200, {
        sent: false,
        configured: false,
        reason: isVercel
          ? `BREVO_API_KEY is missing in Vercel Environment Variables. Add BREVO_API_KEY in Vercel Project Settings -> Environment Variables and redeploy to send emails from ${senderEmail}.`
          : `Add BREVO_API_KEY in Secrets to send emails from ${senderEmail}.`,
      });
    }

    const safeName = escapeHtml(String(recipientName || 'Member'));
    const safeRole = escapeHtml(String(roleLabel || 'BDS Member'));
    const safeStatusTitle = escapeHtml(String(statusTitle || emailSubject));
    const safeMessage = escapeHtml(String(message || ''));
    const safeIssuedId =
      typeof issuedId === 'string' && issuedId.trim() ? escapeHtml(issuedId.trim()) : '';
    const safeIdLabel = escapeHtml(String(idLabel || 'Issued ID'));
    const safeReviewer =
      typeof reviewer === 'string' && reviewer.trim() ? escapeHtml(reviewer.trim()) : '';
    const safeNotes =
      typeof notes === 'string' && notes.trim() ? escapeHtml(notes.trim()) : '';

    const textLines = [
      `Blood Donors Society (BDS) — UET Narowal`,
      ``,
      `Dear ${recipientName || 'Member'},`,
      ``,
      String(message || ''),
      safeIssuedId ? `\n${idLabel || 'Issued ID'}: ${issuedId}` : '',
      reviewer ? `Reviewed by: ${reviewer}` : '',
      notes ? `Notes: ${notes}` : '',
      safeIssuedId
        ? `\nYou can sign in using your registered email, password, and your ${idLabel || 'Issued ID'}.`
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
                    <div style="margin-top:4px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:18px; font-weight:800; color:#b4232c;">${safeIssuedId}</div>
                  </div>`
                : ''
            }
            ${safeReviewer ? `<p style="font-size:12px; color:#475569; margin-bottom:4px;"><strong>Verified / Updated by:</strong> ${safeReviewer}</p>` : ''}
            ${safeNotes ? `<p style="font-size:12px; color:#475569; margin-top:4px;"><strong>Remarks:</strong> ${safeNotes}</p>` : ''}
            <hr style="border:none; border-top:1px solid #e2e8f0; margin:20px 0;" />
            <p style="font-size:12px; color:#64748b; margin-bottom:0;">This is an automated notification from Blood Donors Society (BDS), UET Narowal (${escapeHtml(senderEmail)}).</p>
          </div>
        </div>
      </div>
    `;

    if (brevoKey) {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'api-key': brevoKey,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'BDS UET Narowal', email: senderEmail },
          to: [{ email: toEmail, name: String(recipientName || 'Member') }],
          subject: emailSubject,
          htmlContent: htmlBody,
          textContent: textLines,
        }),
      });
      const brevoData: any = await brevoRes.json().catch(() => ({}));
      if (!brevoRes.ok) {
        return sendJson(res, 502, {
          sent: false,
          configured: true,
          provider: 'brevo',
          error: brevoData?.message || `Brevo API rejected the email request (HTTP ${brevoRes.status}).`,
        });
      }
      return sendJson(res, 200, {
        sent: true,
        configured: true,
        provider: 'brevo',
        messageId: brevoData?.messageId,
      });
    }

    const fromAddress = process.env.EMAIL_FROM?.trim() || `BDS UET Narowal <${senderEmail}>`;

    if (resendKey) {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toEmail],
          subject: emailSubject,
          html: htmlBody,
          text: textLines,
        }),
      });
      const resendData: any = await resendRes.json().catch(() => ({}));
      if (!resendRes.ok) {
        return sendJson(res, 502, {
          sent: false,
          configured: true,
          provider: 'resend',
          error: resendData?.message || 'Resend API rejected the email request.',
        });
      }
      return sendJson(res, 200, {
        sent: true,
        configured: true,
        provider: 'resend',
        messageId: resendData?.id,
      });
    }

    const nodemailerMod = await import('nodemailer');
    const nodemailer = nodemailerMod.default || nodemailerMod;
    const transporter = smtpHost
      ? nodemailer.createTransport({
          host: smtpHost,
          port: parseInt(process.env.SMTP_PORT || '587', 10) || 587,
          secure:
            process.env.SMTP_SECURE === 'true' ||
            (parseInt(process.env.SMTP_PORT || '587', 10) || 587) === 465,
          auth: { user: smtpUser!, pass: smtpPass! },
        })
      : nodemailer.createTransport({
          service: 'gmail',
          auth: { user: gmailUser, pass: gmailPass! },
        });

    const info = await transporter.sendMail({
      from: fromAddress,
      to: toEmail,
      subject: emailSubject,
      text: textLines,
      html: htmlBody,
    });

    return sendJson(res, 200, {
      sent: true,
      configured: true,
      provider: smtpHost ? 'smtp' : 'gmail',
      messageId: info.messageId,
    });
  } catch (err: any) {
    console.error('Vercel /api/send-email error:', err);
    return sendJson(res, 502, {
      sent: false,
      configured: true,
      error: err?.message || 'Failed to send email.',
    });
  }
}
