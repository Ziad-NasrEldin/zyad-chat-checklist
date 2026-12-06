'use strict';

const { validate, sign } = require('../lib/ask-payload');

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(obj));
}

function readJson(req) {
  if (req.body != null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return Promise.resolve(req.body);
  }
  const raw = typeof req.body === 'string'
    ? req.body
    : Buffer.isBuffer(req.body)
      ? req.body.toString('utf8')
      : null;
  if (raw != null) {
    return new Promise((resolve, reject) => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (err) { reject(err); }
    });
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const s = Buffer.concat(chunks).toString('utf8');
      if (!s) return resolve({});
      try { resolve(JSON.parse(s)); } catch (err) { reject(err); }
    });
    req.on('error', reject);
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Method not allowed' });
  }

  const webhookUrl = process.env.SAVED_ITEMS_WEBHOOK_URL;
  const secret = process.env.SAVED_ITEMS_WEBHOOK_SECRET;
  if (!webhookUrl || !secret) {
    return send(res, 500, { error: 'Server not configured' });
  }

  let body;
  try {
    body = await readJson(req);
  } catch {
    return send(res, 400, { error: 'Invalid JSON' });
  }

  const checked = validate(body);
  if (checked.error) return send(res, checked.status || 400, { error: checked.error });

  const rawBody = checked.rawBody;
  const { header } = sign(rawBody, secret);

  let upstream;
  try {
    upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Saved-Items-Signature': header,
      },
      body: rawBody,
    });
  } catch {
    return send(res, 502, { error: 'Upstream request failed' });
  }

  // Return the upstream status only — never the webhook URL, secret, or raw upstream body.
  return send(res, upstream.status, { ok: upstream.ok, status: upstream.status });
};
