import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10) || 3000;

app.use(express.json());

interface ServerNotificationPayload {
  id: string;
  userId?: string;
  recipientRole?: string;
  targetUserId?: string;
  targetDonorId?: string;
  targetEmail?: string;
  actorName?: string;
  actorRole?: string;
  sourceClientId?: string;
  entityType?: string;
  title: string;
  message: string;
  type: 'emergency' | 'match' | 'campaign' | 'system' | 'reminder';
  category?: string;
  targetTab?: string;
  read: boolean;
  actionLink?: string;
  timestamp: string;
}

const MAX_SERVER_NOTIFICATIONS = 120;
const serverNotifications: ServerNotificationPayload[] = [];
const serverNotificationIds = new Set<string>();
const wsClients = new Set<WebSocket>();

function recordServerNotification(raw: Partial<ServerNotificationPayload>): {
  notification: ServerNotificationPayload;
  isNew: boolean;
} {
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const existing = serverNotifications.find((n) => n.id === id);
  if (existing) {
    return { notification: existing, isNew: false };
  }

  const normalized: ServerNotificationPayload = {
    id,
    userId: raw.userId,
    recipientRole: raw.recipientRole,
    targetUserId: raw.targetUserId,
    targetDonorId: raw.targetDonorId,
    targetEmail: raw.targetEmail,
    actorName: raw.actorName,
    actorRole: raw.actorRole,
    sourceClientId: raw.sourceClientId,
    entityType: raw.entityType,
    title: String(raw.title || 'BDS Notification'),
    message: String(raw.message || ''),
    type: (raw.type as ServerNotificationPayload['type']) || 'system',
    category: raw.category,
    targetTab: raw.targetTab,
    read: Boolean(raw.read),
    actionLink: raw.actionLink,
    timestamp: raw.timestamp || new Date().toISOString(),
  };

  serverNotificationIds.add(id);
  serverNotifications.unshift(normalized);
  if (serverNotifications.length > MAX_SERVER_NOTIFICATIONS) {
    const removed = serverNotifications.pop();
    if (removed) serverNotificationIds.delete(removed.id);
  }
  return { notification: normalized, isNew: true };
}

function broadcastWsEvent(event: string, payload: unknown, excludeSocket?: WebSocket) {
  const serialized = JSON.stringify({ event, payload });
  for (const client of wsClients) {
    if (client !== excludeSocket && client.readyState === WebSocket.OPEN) {
      try {
        client.send(serialized);
      } catch {
        // ignore closed client socket
      }
    }
  }
}

app.get('/api/notifications', (_req, res) => {
  res.json({ notifications: serverNotifications });
});

app.post('/api/notifications', (req, res) => {
  const body = req.body;
  if (!body || typeof body.title !== 'string' || !body.title.trim()) {
    return res.status(400).json({ error: 'Notification title is required' });
  }
  const { notification, isNew } = recordServerNotification(body);
  if (isNew) {
    broadcastWsEvent('notification:created', notification);
  }
  return res.status(isNew ? 201 : 200).json({ notification, isNew });
});

app.patch('/api/notifications/read', (req, res) => {
  const { id, all } = req.body || {};
  if (all) {
    for (const n of serverNotifications) {
      n.read = true;
    }
    broadcastWsEvent('notification:read', { all: true });
    return res.json({ ok: true });
  }
  if (typeof id === 'string' && id.trim()) {
    const target = serverNotifications.find((n) => n.id === id);
    if (target) target.read = true;
    broadcastWsEvent('notification:read', { id });
    return res.json({ ok: true });
  }
  return res.status(400).json({ error: 'Provide notification id or all: true' });
});

// =============================================================================
// TRANSACTIONAL EMAIL DELIVERY (SMTP / Resend)
// =============================================================================
function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DEFAULT_SENDER_EMAIL = 'bdssuet@gmail.com';

function getEmailProviderConfig(): {
  configured: boolean;
  provider: 'gmail' | 'smtp' | 'resend' | null;
  senderEmail: string;
} {
  const gmailUser =
    process.env.GMAIL_USER?.trim() ||
    process.env.SMTP_USER?.trim() ||
    DEFAULT_SENDER_EMAIL;
  const gmailPass =
    process.env.GMAIL_APP_PASSWORD?.trim() ||
    (!process.env.SMTP_HOST?.trim() ? process.env.SMTP_PASS?.trim() : '');

  if (gmailPass) {
    return { configured: true, provider: 'gmail', senderEmail: gmailUser };
  }
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    return { configured: true, provider: 'smtp', senderEmail: process.env.SMTP_USER.trim() };
  }
  if (process.env.RESEND_API_KEY?.trim()) {
    return { configured: true, provider: 'resend', senderEmail: DEFAULT_SENDER_EMAIL };
  }
  return { configured: false, provider: null, senderEmail: gmailUser };
}

app.get('/api/email-status', (_req, res) => {
  const status = getEmailProviderConfig();
  res.json(status);
});

app.post('/api/send-email', async (req, res) => {
  try {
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
    } = req.body || {};

    const toEmail = typeof to === 'string' ? to.trim() : '';
    const emailSubject = typeof subject === 'string' ? subject.trim() : '';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!toEmail || !emailPattern.test(toEmail)) {
      return res.status(400).json({ sent: false, error: 'Valid recipient email address is required.' });
    }
    if (!emailSubject) {
      return res.status(400).json({ sent: false, error: 'Email subject is required.' });
    }

    const { configured, provider, senderEmail } = getEmailProviderConfig();
    if (!configured || !provider) {
      return res.status(200).json({
        sent: false,
        configured: false,
        reason: `Add GMAIL_APP_PASSWORD in Secrets to send emails from ${senderEmail}.`,
      });
    }

    const safeName = escapeHtml(String(recipientName || 'Member'));
    const safeRole = escapeHtml(String(roleLabel || 'BDS Member'));
    const safeStatusTitle = escapeHtml(String(statusTitle || emailSubject));
    const safeMessage = escapeHtml(String(message || ''));
    const safeIssuedId = typeof issuedId === 'string' && issuedId.trim() ? escapeHtml(issuedId.trim()) : '';
    const safeIdLabel = escapeHtml(String(idLabel || 'Issued ID'));
    const safeReviewer = typeof reviewer === 'string' && reviewer.trim() ? escapeHtml(reviewer.trim()) : '';
    const safeNotes = typeof notes === 'string' && notes.trim() ? escapeHtml(notes.trim()) : '';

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

    const fromAddress =
      process.env.EMAIL_FROM?.trim() || `BDS UET Narowal <${senderEmail}>`;

    if (provider === 'resend') {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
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
        return res.status(502).json({
          sent: false,
          configured: true,
          provider: 'resend',
          error: resendData?.message || 'Resend API rejected the email request.',
        });
      }
      return res.json({
        sent: true,
        configured: true,
        provider: 'resend',
        messageId: resendData?.id,
      });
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
      to: toEmail,
      subject: emailSubject,
      text: textLines,
      html: htmlBody,
    });

    return res.json({
      sent: true,
      configured: true,
      provider,
      messageId: info.messageId,
    });
  } catch (err: any) {
    console.error('Send email endpoint error:', err);
    return res.status(502).json({
      sent: false,
      configured: true,
      error: err?.message || 'Failed to send email.',
    });
  }
});

// Initialize Gemini client with user-agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Health check endpoints for Google Cloud Run / App Engine probes
app.get(['/healthz', '/_ah/health', '/health'], (_req, res) => {
  res.status(200).send('OK');
});

// Chatbot API endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, message } = req.body;
    const userPrompt = message || (Array.isArray(messages) && messages[messages.length - 1]?.content);

    if (!userPrompt) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const contents = [];
    if (Array.isArray(messages) && messages.length > 0) {
      for (const m of messages) {
        contents.push({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content) }],
        });
      }
    } else {
      contents.push({
        role: 'user',
        parts: [{ text: String(userPrompt) }],
      });
    }

    const systemInstruction = `You are "BDS AI Assistant", the official digital guide for the Blood Donor Society (BDS) at UET Narowal.
You provide accurate, compassionate, and helpful information about:
- Blood donation criteria: Age 18-60, weight >= 50 kg, min 90 days between donations, hemoglobin >= 12.5 g/dL, normal blood pressure, good health.
- Blood compatibility: O- is universal whole blood donor, AB+ is universal recipient, Rh positive/negative rules.
- Thalassemia support in Narowal: Routine transfusion requirements for children, free screening camps, importance of pre-marital thalassemia minor testing.
- BDS UET Narowal activities: Campus blood drives in Main Auditorium, volunteer wings, emergency cold-chain delivery to DHQ Hospital Narowal.
- Preparation & aftercare: Rest well, drink plenty of water, have an iron-rich meal 2-3 hours prior, rest 10-15 mins after donation, drink juice.
- Language: English & Urdu (or Roman Urdu) friendly.
- Medical disclaimer: For urgent life-threatening emergencies, advise calling Rescue 1122 or visiting DHQ Narowal emergency immediately.`;

    let reply = '';
    if (process.env.GEMINI_API_KEY) {
      const callPromise = ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 4000)
      );

      const response: any = await Promise.race([callPromise, timeoutPromise]);
      reply = response?.text || '';
    }

    if (!reply) {
      throw new Error('Fallback needed');
    }

    return res.json({ reply });
  } catch (error: any) {
    console.error('Chat endpoint error:', error);
    // Helpful fallback answer if GEMINI_API_KEY is not set or network fails
    const userText = String(req.body?.message || (Array.isArray(req.body?.messages) && req.body.messages[req.body.messages.length - 1]?.content) || '').toLowerCase();
    let fallbackReply = 'Assalam-o-Alaikum! Welcome to Blood Donor Society (BDS) UET Narowal. ';
    if (userText.includes('donate') || userText.includes('eligible') || userText.includes('requirement')) {
      fallbackReply += 'To donate blood, you must be between 18-60 years old, weigh at least 50 kg (110 lbs), have a hemoglobin level above 12.5 g/dL, and have rested at least 90 days since your last donation. You can register anytime on our Donate page.';
    } else if (userText.includes('emergency') || userText.includes('urgent') || userText.includes('need blood')) {
      fallbackReply += 'For urgent blood requests in Narowal (DHQ Hospital, Christian Hospital), please submit an Emergency Request from the menu or call our 24/7 hotline at +92 312 9901842 / +92 300 1234567. In life-threatening emergencies, dial Rescue 1122 immediately.';
    } else if (userText.includes('camp') || userText.includes('event')) {
      fallbackReply += 'Upcoming BDS events: 1) Annual Grand UET Narowal Blood Drive 2026 on Sept 15, 2026 (09:00 AM - 05:00 PM) at Main Campus Lawn; 2) UET Narowal Thalassemia Support & Screening Drive on Sept 24, 2026 (10:00 AM - 04:00 PM) at Auditorium Hall. Visit the Events page to view schedules and book your slot!';
    } else if (userText.includes('compatibility') || userText.includes('type') || userText.includes('group')) {
      fallbackReply += 'O-negative (O-) is the universal donor for whole red blood cells, while AB-positive (AB+) is the universal recipient. Check our Find Donor page to filter compatible donors.';
    } else {
      fallbackReply += 'I can help you with blood donation eligibility, urgent blood requests in Narowal, blood group compatibility, and BDS campus activities. How may I help you?';
    }
    return res.json({ reply: fallbackReply });
  }
});

// Setup Vite middleware in dev or static files in production
const isProduction = process.env.NODE_ENV === 'production';

if (!isProduction) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  const distPath = fs.existsSync(path.resolve(process.cwd(), 'dist'))
    ? path.resolve(process.cwd(), 'dist')
    : path.join(__dirname, 'dist');

  app.use(express.static(distPath));

  app.get('*', (_req, res) => {
    const indexPath = path.join(distPath, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(200).send('Application is ready.');
    }
  });
}

const httpServer = http.createServer(app);

const wss = new WebSocketServer({
  server: httpServer,
  path: '/ws/notifications',
});

wss.on('connection', (socket) => {
  wsClients.add(socket);

  try {
    socket.send(
      JSON.stringify({
        event: 'notifications:init',
        payload: serverNotifications,
      })
    );
  } catch {
    // ignore initial send error
  }

  socket.on('message', (rawData) => {
    try {
      const parsed = JSON.parse(String(rawData));
      if (!parsed || typeof parsed.event !== 'string') return;

      if (parsed.event === 'ping') {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ event: 'pong' }));
        }
        return;
      }

      if (parsed.event === 'notification:emit' && parsed.payload && parsed.payload.title) {
        const { notification, isNew } = recordServerNotification(parsed.payload);
        if (isNew) {
          broadcastWsEvent('notification:created', notification, socket);
        }
        return;
      }

      if (parsed.event === 'notification:read' && parsed.payload) {
        const { id, all } = parsed.payload;
        if (all) {
          for (const n of serverNotifications) {
            n.read = true;
          }
          broadcastWsEvent('notification:read', { all: true }, socket);
        } else if (typeof id === 'string' && id.trim()) {
          const target = serverNotifications.find((n) => n.id === id);
          if (target) target.read = true;
          broadcastWsEvent('notification:read', { id }, socket);
        }
      }
    } catch {
      // ignore malformed messages
    }
  });

  socket.on('close', () => {
    wsClients.delete(socket);
  });

  socket.on('error', () => {
    wsClients.delete(socket);
  });
});

const server = httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on 0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
});

server.on('error', (err) => {
  console.error('Server error:', err);
});

process.on('SIGTERM', () => {
  wss.close();
  server.close(() => {
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  wss.close();
  server.close(() => {
    process.exit(0);
  });
});
