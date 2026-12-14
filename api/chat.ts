import { GoogleGenAI } from '@google/genai';
import { ApiRequest, ApiResponse, applyCors, readJsonBody } from './_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body: any = {};
  try {
    body = await readJsonBody(req);
    const { messages, message } = body;
    const userPrompt =
      message || (Array.isArray(messages) && messages[messages.length - 1]?.content);

    if (!userPrompt) {
      return res.status(400).json({ error: 'Message is required' });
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

    return res.status(200).json({ reply });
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
    return res.status(200).json({ reply: fallbackReply });
  }
}
