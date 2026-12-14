import { ApiRequest, ApiResponse, applyCors, readJsonBody } from '../_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'PATCH' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const body = await readJsonBody(req);
  return res.status(200).json({
    submission: body?.submissionSnapshot || null,
    publishedItem: body?.publishedItem || null,
  });
}
