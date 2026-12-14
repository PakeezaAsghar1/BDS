import { ApiRequest, ApiResponse, applyCors, readJsonBody } from './_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;

  if (req.method === 'GET') {
    return res.status(200).json({ submissions: [], approvedItems: [] });
  }

  if (req.method === 'POST') {
    const body = await readJsonBody(req);
    return res.status(201).json({ submission: body || null, isNew: false });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
