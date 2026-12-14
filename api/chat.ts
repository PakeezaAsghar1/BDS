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
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  let body: any = {};
  try {
    body = await readJsonBody(req);
    const { messages, message } = body;
    const userPrompt =
      message || (Array.isArray(messages) && messages[messages.length - 1]?.content);

    if (!userPrompt) {
      return sendJson(res, 400, { error: 'Message is required' });
    }

    const contents: any[] = [];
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
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const callPromise = ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 6000)
      );
      const response: any = await Promise.race([callPromise, timeoutPromise]);
      reply = response?.text || '';
    }

    if (!reply) {
      throw new Error('Fallback needed');
    }

    return sendJson(res, 200, { reply });
  } catch {
    const userText = String(
      body?.message ||
        (Array.isArray(body?.messages) && body.messages[body.messages.length - 1]?.content) ||
        ''
    ).toLowerCase();
    let fallbackReply =
      'Assalam-o-Alaikum! Welcome to Blood Donor Society (BDS) UET Narowal. ';
    if (userText.includes('donate') || userText.includes('eligible') || userText.includes('requirement')) {
      fallbackReply +=
        'To donate blood, you must be between 18-60 years old, weigh at least 50 kg (110 lbs), have a hemoglobin level above 12.5 g/dL, and have rested at least 90 days since your last donation.';
    } else if (userText.includes('emergency') || userText.includes('urgent') || userText.includes('need blood')) {
      fallbackReply +=
        'For urgent blood requests in Narowal (DHQ Hospital, Alshifa Hospital, Sahara Medical Complex), please submit an Emergency Request from the menu or dial Rescue 1122 in life-threatening emergencies.';
    } else if (userText.includes('compatibility') || userText.includes('type') || userText.includes('group')) {
      fallbackReply +=
        'O-negative (O-) is the universal donor for whole red blood cells, while AB-positive (AB+) is the universal recipient.';
    } else {
      fallbackReply +=
        'I can help you with blood donation eligibility, urgent blood requests in Narowal, blood group compatibility, and BDS campus activities.';
    }
    return sendJson(res, 200, { reply: fallbackReply });
  }
}
