import {
  ApiRequest,
  ApiResponse,
  applyCors,
  getEmailProviderConfig,
} from './_lib/email';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const status = getEmailProviderConfig(req);
  return res.status(200).json(status);
}
