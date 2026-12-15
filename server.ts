import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import nodemailer from 'nodemailer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10) || 3000;

app.use(express.json({ limit: '15mb' }));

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

  const parsedRawMs =
    typeof raw.timestamp === 'string' && !Number.isNaN(Date.parse(raw.timestamp))
      ? Date.parse(raw.timestamp)
      : Date.now();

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
    timestamp: new Date(parsedRawMs).toISOString(),
  };

  serverNotificationIds.add(id);
  serverNotifications.unshift(normalized);
  serverNotifications.sort(
    (a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0)
  );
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
// REAL-TIME GALLERY MOMENT SUBMISSIONS & ADMIN VERIFICATION SYNC
// =============================================================================
interface ServerGallerySubmission {
  id: string;
  title: string;
  category: 'camps' | 'volunteers' | 'rallies' | 'emergency' | 'campus';
  categoryLabel: string;
  image: string;
  location: string;
  date: string;
  description: string;
  stats?: string;
  submittedBy: string;
  submitterEmail?: string;
  submitterRole?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt: string;
  publishedItemId?: string;
}

const MAX_GALLERY_SUBMISSIONS = 60;
const serverGallerySubmissions: ServerGallerySubmission[] = [];
const serverApprovedGalleryItems: any[] = [];

function recordServerGallerySubmission(raw: Partial<ServerGallerySubmission>): {
  submission: ServerGallerySubmission;
  isNew: boolean;
} {
  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `gsub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const existing = serverGallerySubmissions.find((s) => s.id === id);
  if (existing) {
    return { submission: existing, isNew: false };
  }

  const allowedCats = ['camps', 'volunteers', 'rallies', 'emergency', 'campus'] as const;
  const safeCategory = allowedCats.includes(raw.category as any)
    ? (raw.category as ServerGallerySubmission['category'])
    : 'camps';

  const normalized: ServerGallerySubmission = {
    id,
    title: String(raw.title || 'Campus Moment').trim(),
    category: safeCategory,
    categoryLabel: String(raw.categoryLabel || 'Blood Camp').trim(),
    image: String(raw.image || ''),
    location: String(raw.location || 'UET Narowal Campus').trim(),
    date: String(
      raw.date ||
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    ).trim(),
    description: String(raw.description || raw.title || '').trim(),
    stats: typeof raw.stats === 'string' ? raw.stats : undefined,
    submittedBy: String(raw.submittedBy || 'Campus Contributor').trim(),
    submitterEmail: typeof raw.submitterEmail === 'string' ? raw.submitterEmail.trim() : undefined,
    submitterRole: typeof raw.submitterRole === 'string' ? raw.submitterRole : undefined,
    status: raw.status === 'approved' || raw.status === 'rejected' ? raw.status : 'pending',
    rejectionReason: typeof raw.rejectionReason === 'string' ? raw.rejectionReason : undefined,
    reviewedBy: typeof raw.reviewedBy === 'string' ? raw.reviewedBy : undefined,
    reviewedAt: typeof raw.reviewedAt === 'string' ? raw.reviewedAt : undefined,
    submittedAt: raw.submittedAt || new Date().toISOString(),
    publishedItemId: typeof raw.publishedItemId === 'string' ? raw.publishedItemId : undefined,
  };

  serverGallerySubmissions.unshift(normalized);
  if (serverGallerySubmissions.length > MAX_GALLERY_SUBMISSIONS) {
    serverGallerySubmissions.pop();
  }
  return { submission: normalized, isNew: true };
}

app.get('/api/gallery-submissions', (_req, res) => {
  res.json({
    submissions: serverGallerySubmissions,
    approvedItems: serverApprovedGalleryItems,
  });
});

app.post('/api/gallery-submissions', (req, res) => {
  const body = req.body;
  if (!body || typeof body.title !== 'string' || !body.title.trim()) {
    return res.status(400).json({ error: 'Moment title is required' });
  }
  if (typeof body.image !== 'string' || !body.image.trim()) {
    return res.status(400).json({ error: 'Photo is required for gallery verification' });
  }
  const { submission, isNew } = recordServerGallerySubmission(body);
  if (isNew) {
    broadcastWsEvent('gallery:submission_created', { submission });
  }
  return res.status(isNew ? 201 : 200).json({ submission, isNew });
});

app.patch('/api/gallery-submissions/:id', (req, res) => {
  const { id } = req.params;
  const { status, rejectionReason, reviewedBy, reviewedAt, publishedItemId, publishedItem, submissionSnapshot } =
    req.body || {};

  if (status !== 'approved' && status !== 'rejected') {
    return res.status(400).json({ error: 'Status must be approved or rejected' });
  }

  let target = serverGallerySubmissions.find((s) => s.id === id);
  if (!target && submissionSnapshot && typeof submissionSnapshot === 'object') {
    target = recordServerGallerySubmission({ ...submissionSnapshot, id }).submission;
  }

  if (!target) {
    return res.status(404).json({ error: 'Gallery submission not found' });
  }

  target.status = status;
  target.reviewedBy = typeof reviewedBy === 'string' ? reviewedBy : target.reviewedBy;
  target.reviewedAt = typeof reviewedAt === 'string' ? reviewedAt : new Date().toISOString();
  if (status === 'rejected' && typeof rejectionReason === 'string') {
    target.rejectionReason = rejectionReason;
  }
  if (status === 'approved' && typeof publishedItemId === 'string') {
    target.publishedItemId = publishedItemId;
  }

  if (status === 'approved' && publishedItem && publishedItem.id) {
    if (!serverApprovedGalleryItems.some((item) => item.id === publishedItem.id)) {
      serverApprovedGalleryItems.unshift(publishedItem);
      if (serverApprovedGalleryItems.length > MAX_GALLERY_SUBMISSIONS) {
        serverApprovedGalleryItems.pop();
      }
    }
  }

  broadcastWsEvent('gallery:submission_updated', {
    submission: target,
    publishedItem: status === 'approved' ? publishedItem || null : null,
  });

  return res.json({ submission: target, publishedItem: publishedItem || null });
});

// =============================================================================
// REAL-TIME SITE CONTACT & CORE TEAM SYNC ACROSS SESSIONS
// =============================================================================
interface ServerSiteContact {
  officialEmail: string;
  primaryPhone: string;
  secondaryPhone: string;
  tertiaryPhone: string;
  campusLocation: string;
  updatedAt: string;
  updatedBy?: string;
}

let serverSiteContact: ServerSiteContact | null = null;
let serverCoreTeamSnapshot: { members: any[]; updatedAt: string } | null = null;

app.get('/api/site-contact', (_req, res) => {
  res.json({ siteContact: serverSiteContact });
});

app.post('/api/site-contact', (req, res) => {
  const body = req.body || {};
  const officialEmail =
    typeof body.officialEmail === 'string' && body.officialEmail.trim()
      ? body.officialEmail.trim()
      : serverSiteContact?.officialEmail || 'bdssuet@gmail.com';
  const primaryPhone =
    typeof body.primaryPhone === 'string' && body.primaryPhone.trim()
      ? body.primaryPhone.trim()
      : serverSiteContact?.primaryPhone || '+92 340 3300032';
  const secondaryPhone =
    typeof body.secondaryPhone === 'string'
      ? body.secondaryPhone.trim()
      : serverSiteContact?.secondaryPhone ?? '+92 313 4129250';
  const tertiaryPhone =
    typeof body.tertiaryPhone === 'string'
      ? body.tertiaryPhone.trim()
      : serverSiteContact?.tertiaryPhone ?? '+92 325 9782399';
  const campusLocation =
    typeof body.campusLocation === 'string' && body.campusLocation.trim()
      ? body.campusLocation.trim()
      : serverSiteContact?.campusLocation ||
        'UET Narowal Campus, Adda Siraj, Muridke-Narowal Road, Narowal';

  serverSiteContact = {
    officialEmail,
    primaryPhone,
    secondaryPhone,
    tertiaryPhone,
    campusLocation,
    updatedAt: typeof body.updatedAt === 'string' ? body.updatedAt : new Date().toISOString(),
    updatedBy: typeof body.updatedBy === 'string' ? body.updatedBy : undefined,
  };

  broadcastWsEvent('site-contact:updated', serverSiteContact);
  return res.json({ siteContact: serverSiteContact });
});

app.get('/api/core-team', (_req, res) => {
  res.json(serverCoreTeamSnapshot || { members: null, updatedAt: null });
});

app.post('/api/core-team', (req, res) => {
  const { members, updatedAt } = req.body || {};
  if (!Array.isArray(members)) {
    return res.status(400).json({ error: 'members array is required' });
  }
  serverCoreTeamSnapshot = {
    members,
    updatedAt: typeof updatedAt === 'string' ? updatedAt : new Date().toISOString(),
  };
  broadcastWsEvent('core-team:updated', serverCoreTeamSnapshot);
  return res.json(serverCoreTeamSnapshot);
});

// =============================================================================
// REAL-TIME BLOOD REQUESTS & DONATION RECORDS LEDGER SYNC ACROSS SESSIONS
// =============================================================================
const MAX_SERVER_LEDGER = 250;
const serverBloodRequests: any[] = [];
const serverDonationRecords: any[] = [];

function upsertServerItem(list: any[], item: any) {
  if (!item || typeof item.id !== 'string' || !item.id.trim()) return null;
  const idx = list.findIndex((existing) => existing.id === item.id);
  if (idx >= 0) {
    const merged = { ...list[idx], ...item };
    list[idx] = merged;
    return merged;
  }
  list.unshift(item);
  if (list.length > MAX_SERVER_LEDGER) {
    list.pop();
  }
  return item;
}

app.get('/api/blood-ledger', (_req, res) => {
  res.json({
    requests: serverBloodRequests,
    donationRecords: serverDonationRecords,
  });
});

app.post('/api/blood-requests/sync', (req, res) => {
  const incoming = req.body?.request || req.body;
  if (!incoming || typeof incoming.id !== 'string' || !incoming.id.trim()) {
    return res.status(400).json({ error: 'Valid blood request payload with id is required' });
  }
  const saved = upsertServerItem(serverBloodRequests, incoming);
  broadcastWsEvent('blood-request:synced', { request: saved });
  return res.json({ request: saved });
});

app.post('/api/donation-records/sync', (req, res) => {
  const incoming = req.body?.record || req.body;
  if (!incoming || typeof incoming.id !== 'string' || !incoming.id.trim()) {
    return res.status(400).json({ error: 'Valid donation record payload with id is required' });
  }
  const saved = upsertServerItem(serverDonationRecords, incoming);
  broadcastWsEvent('donation-record:synced', { record: saved });
  return res.json({ record: saved });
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

function isPublishedEnvironment(req?: express.Request): boolean {
  const host = (req?.get('x-forwarded-host') || req?.get('host') || '').toLowerCase();
  return process.env.NODE_ENV === 'production' || host.includes('ais-pre-');
}

function buildMissingEmailKeyMessage(senderEmail: string, published: boolean): string {
  if (published) {
    return `BREVO_API_KEY is not present on this Shared/Published app URL. AI Studio Secrets only apply in the Development preview unless BREVO_API_KEY is added to the Cloud Run deployment environment.`;
  }
  return `Add BREVO_API_KEY (or GMAIL_APP_PASSWORD) in AI Studio Secrets to send emails from ${senderEmail}.`;
}

function getEmailProviderConfig(req?: express.Request): {
  configured: boolean;
  provider: 'gmail' | 'brevo' | 'smtp' | 'resend' | null;
  senderEmail: string;
  environment: 'published' | 'development';
  reason?: string;
} {
  const published = isPublishedEnvironment(req);
  const environment: 'published' | 'development' = published ? 'published' : 'development';
  const explicitFromEmail = process.env.EMAIL_FROM?.match(/<([^>]+)>/)?.[1]?.trim() ||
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
      explicitFromEmail ||
      (isBrevoRelay ? DEFAULT_SENDER_EMAIL : smtpUser);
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
  return {
    configured: false,
    provider: null,
    senderEmail,
    environment,
    reason: buildMissingEmailKeyMessage(senderEmail, published),
  };
}

app.get('/api/email-status', (req, res) => {
  const status = getEmailProviderConfig(req);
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

    const { configured, provider, senderEmail, reason } = getEmailProviderConfig(req);
    if (!configured || !provider) {
      return res.status(200).json({
        sent: false,
        configured: false,
        reason: reason || buildMissingEmailKeyMessage(senderEmail, isPublishedEnvironment(req)),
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
          to: [{ email: toEmail, name: String(recipientName || 'Member') }],
          subject: emailSubject,
          htmlContent: htmlBody,
          textContent: textLines,
        }),
      });
      const brevoData: any = await brevoRes.json().catch(() => ({}));
      if (!brevoRes.ok) {
        return res.status(502).json({
          sent: false,
          configured: true,
          provider: 'brevo',
          error: brevoData?.message || 'Brevo API rejected the email request.',
        });
      }
      return res.json({
        sent: true,
        configured: true,
        provider: 'brevo',
        messageId: brevoData?.messageId,
      });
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

// =============================================================================
// PASSWORD RESET OTP REQUEST & VERIFICATION (SERVER-ENFORCED)
// =============================================================================
interface PasswordResetOtpRecord {
  codeHash: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

const passwordResetOtps = new Map<string, PasswordResetOtpRecord>();
const OTP_EXPIRY_MS = 15 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHash('sha256')
    .update(`${email.toLowerCase().trim()}::${code.trim()}`)
    .digest('hex');
}

async function sendServerTransactionalEmail(params: {
  to: string;
  recipientName: string;
  roleLabel: string;
  subject: string;
  statusTitle: string;
  issuedId?: string;
  idLabel?: string;
  message: string;
  notes?: string;
  req?: express.Request;
}): Promise<{ sent: boolean; configured: boolean; provider?: string; reason?: string; error?: string }> {
  const { configured, provider, senderEmail, reason } = getEmailProviderConfig(params.req);
  if (!configured || !provider) {
    const missingMsg = reason || buildMissingEmailKeyMessage(senderEmail, isPublishedEnvironment(params.req));
    return {
      sent: false,
      configured: false,
      reason: missingMsg,
      error: missingMsg,
    };
  }

  const safeName = escapeHtml(params.recipientName || 'Member');
  const safeRole = escapeHtml(params.roleLabel || 'BDS Member');
  const safeStatusTitle = escapeHtml(params.statusTitle || params.subject);
  const safeMessage = escapeHtml(params.message);
  const safeIssuedId = params.issuedId ? escapeHtml(params.issuedId) : '';
  const safeIdLabel = escapeHtml(params.idLabel || 'Verification Code');
  const safeNotes = params.notes ? escapeHtml(params.notes) : '';

  const textLines = [
    `Blood Donors Society (BDS) — UET Narowal`,
    ``,
    `Dear ${params.recipientName || 'Member'},`,
    ``,
    params.message,
    params.issuedId ? `\n${params.idLabel || 'Verification Code'}: ${params.issuedId}` : '',
    params.notes ? `Details: ${params.notes}` : '',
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
                  <div style="margin-top:4px; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:22px; letter-spacing:4px; font-weight:800; color:#b4232c;">${safeIssuedId}</div>
                </div>`
              : ''
          }
          ${safeNotes ? `<p style="font-size:12px; color:#475569; margin-top:4px;"><strong>Security Note:</strong> ${safeNotes}</p>` : ''}
          <hr style="border:none; border-top:1px solid #e2e8f0; margin:20px 0;" />
          <p style="font-size:12px; color:#64748b; margin-bottom:0;">This is an automated security email from Blood Donors Society (BDS), UET Narowal (${escapeHtml(senderEmail)}).</p>
        </div>
      </div>
    </div>
  `;

  const fromAddress = process.env.EMAIL_FROM?.trim() || `BDS UET Narowal <${senderEmail}>`;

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
        to: [{ email: params.to, name: params.recipientName || 'Member' }],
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
    return { sent: true, configured: true, provider: 'brevo' };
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
    return { sent: true, configured: true, provider: 'resend' };
  }

  const transporter =
    provider === 'gmail'
      ? nodemailer.createTransport({
          service: 'gmail',
          auth: {
            user: senderEmail,
            pass: (process.env.GMAIL_APP_PASSWORD?.trim() || process.env.SMTP_PASS?.trim())!,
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

  await transporter.sendMail({
    from: fromAddress,
    to: params.to,
    subject: params.subject,
    text: textLines,
    html: htmlBody,
  });

  return { sent: true, configured: true, provider };
}

app.post('/api/auth/password-reset/request', async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const recipientName =
      typeof req.body?.recipientName === 'string' && req.body.recipientName.trim()
        ? req.body.recipientName.trim()
        : 'BDS Member';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!rawEmail || !emailPattern.test(rawEmail)) {
      return res.status(400).json({ sent: false, error: 'Please enter a valid email address.' });
    }

    const existing = passwordResetOtps.get(rawEmail);
    const now = Date.now();
    if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        sent: false,
        error: `Please wait ${waitSec}s before requesting another reset code.`,
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    passwordResetOtps.set(rawEmail, {
      codeHash: hashOtpCode(rawEmail, code),
      expiresAt: now + OTP_EXPIRY_MS,
      attempts: 0,
      lastSentAt: now,
    });

    const emailRes = await sendServerTransactionalEmail({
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
      req,
    });

    if (!emailRes.sent) {
      passwordResetOtps.delete(rawEmail);
      return res.status(emailRes.configured ? 502 : 503).json({
        sent: false,
        configured: emailRes.configured,
        reason: emailRes.reason,
        error: emailRes.error || 'Unable to send password reset code.',
      });
    }

    return res.json({ sent: true, provider: emailRes.provider });
  } catch (err: any) {
    console.error('Password reset request error:', err);
    return res.status(500).json({ sent: false, error: 'Failed to process password reset request.' });
  }
});

app.post('/api/auth/password-reset/verify', (req, res) => {
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

  if (!rawEmail || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ verified: false, error: 'Enter a valid email and 6-digit reset code.' });
  }

  const record = passwordResetOtps.get(rawEmail);
  if (!record) {
    return res.status(400).json({ verified: false, error: 'No active reset code found. Request a new code.' });
  }

  if (Date.now() > record.expiresAt) {
    passwordResetOtps.delete(rawEmail);
    return res.status(400).json({ verified: false, error: 'Reset code has expired. Please request a new code.' });
  }

  record.attempts += 1;
  if (record.attempts > OTP_MAX_ATTEMPTS) {
    passwordResetOtps.delete(rawEmail);
    return res.status(429).json({
      verified: false,
      error: 'Too many invalid code attempts. Please request a new reset code.',
    });
  }

  const expectedBuf = Buffer.from(record.codeHash, 'hex');
  const providedBuf = Buffer.from(hashOtpCode(rawEmail, code), 'hex');

  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return res.status(400).json({
      verified: false,
      error: `Invalid verification code (${OTP_MAX_ATTEMPTS - record.attempts} attempt(s) remaining).`,
    });
  }

  passwordResetOtps.delete(rawEmail);
  return res.json({ verified: true });
});

const emailVerificationOtps = new Map<string, PasswordResetOtpRecord>();

app.post('/api/auth/email-verification/request', async (req, res) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const recipientName =
      typeof req.body?.recipientName === 'string' && req.body.recipientName.trim()
        ? req.body.recipientName.trim()
        : 'BDS Donor';
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!rawEmail || !emailPattern.test(rawEmail)) {
      return res.status(400).json({ sent: false, configured: true, error: 'Please enter a valid email address.' });
    }

    const existing = emailVerificationOtps.get(rawEmail);
    const now = Date.now();
    if (existing && now - existing.lastSentAt < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        sent: false,
        configured: true,
        error: `Please wait ${waitSec}s before requesting another verification code.`,
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    emailVerificationOtps.set(rawEmail, {
      codeHash: hashOtpCode(rawEmail, code),
      expiresAt: now + OTP_EXPIRY_MS,
      attempts: 0,
      lastSentAt: now,
    });

    const emailRes = await sendServerTransactionalEmail({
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
      req,
    });

    if (!emailRes.sent) {
      emailVerificationOtps.delete(rawEmail);
      return res.status(emailRes.configured ? 502 : 200).json({
        sent: false,
        configured: emailRes.configured,
        provider: emailRes.provider,
        reason: emailRes.reason,
        error: emailRes.error || 'Unable to send email verification code.',
      });
    }

    return res.json({ sent: true, configured: true, provider: emailRes.provider });
  } catch (err: any) {
    console.error('Email verification request error:', err);
    return res.status(500).json({ sent: false, configured: true, error: 'Failed to send email verification code.' });
  }
});

app.post('/api/auth/email-verification/verify', (req, res) => {
  const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';

  if (!rawEmail || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ verified: false, error: 'Enter a valid email and 6-digit verification code.' });
  }

  const record = emailVerificationOtps.get(rawEmail);
  if (!record) {
    return res.status(400).json({ verified: false, error: 'No active verification code found. Click Resend Code.' });
  }

  if (Date.now() > record.expiresAt) {
    emailVerificationOtps.delete(rawEmail);
    return res.status(400).json({ verified: false, error: 'Verification code has expired. Click Resend Code.' });
  }

  record.attempts += 1;
  if (record.attempts > OTP_MAX_ATTEMPTS) {
    emailVerificationOtps.delete(rawEmail);
    return res.status(429).json({
      verified: false,
      error: 'Too many invalid attempts. Request a new verification code.',
    });
  }

  const expectedBuf = Buffer.from(record.codeHash, 'hex');
  const providedBuf = Buffer.from(hashOtpCode(rawEmail, code), 'hex');

  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return res.status(400).json({
      verified: false,
      error: `Invalid verification code (${OTP_MAX_ATTEMPTS - record.attempts} attempt(s) remaining).`,
    });
  }

  emailVerificationOtps.delete(rawEmail);
  return res.json({ verified: true });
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
    socket.send(
      JSON.stringify({
        event: 'gallery:submissions_init',
        payload: {
          submissions: serverGallerySubmissions,
          approvedItems: serverApprovedGalleryItems,
        },
      })
    );
    if (serverSiteContact) {
      socket.send(
        JSON.stringify({
          event: 'site-contact:init',
          payload: serverSiteContact,
        })
      );
    }
    if (serverCoreTeamSnapshot) {
      socket.send(
        JSON.stringify({
          event: 'core-team:init',
          payload: serverCoreTeamSnapshot,
        })
      );
    }
    if (serverBloodRequests.length > 0 || serverDonationRecords.length > 0) {
      socket.send(
        JSON.stringify({
          event: 'blood-ledger:init',
          payload: {
            requests: serverBloodRequests,
            donationRecords: serverDonationRecords,
          },
        })
      );
    }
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
