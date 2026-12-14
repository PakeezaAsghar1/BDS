function sendJson(res: any, statusCode: number, data: unknown) {
  if (typeof res?.status === 'function' && typeof res?.json === 'function') {
    return res.status(statusCode).json(data);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'PATCH, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== 'PATCH' && req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }
  return sendJson(res, 200, {
    submission: req?.body?.submissionSnapshot || null,
    publishedItem: req?.body?.publishedItem || null,
  });
}
