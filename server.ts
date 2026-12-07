import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';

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
