'use strict';

const crypto = require('crypto');

const X_ID = /^\d+$/;
const IG_ID = /^[1-9]\d*$/;

function validate(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Invalid JSON', status: 400 };
  }
  const platform = input.platform;
  if (platform !== 'x' && platform !== 'instagram') {
    return { error: 'Invalid platform', status: 400 };
  }
  const id = input.id == null ? '' : String(input.id);
  if (platform === 'x' && !X_ID.test(id)) {
    return { error: 'Invalid id', status: 400 };
  }
  if (platform === 'instagram' && !IG_ID.test(id)) {
    return { error: 'Invalid id', status: 400 };
  }
  const payload = {
    platform,
    id,
    author: input.author == null ? '' : String(input.author),
    summary: input.summary == null ? '' : String(input.summary),
    url: input.url == null ? '' : String(input.url),
  };
  if (input.test === true) payload.test = true;
  const rawBody = JSON.stringify(payload);
  return { payload, rawBody };
}

function sign(rawBody, secret, t = Math.floor(Date.now() / 1000)) {
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${t}.${rawBody}`, 'utf8')
    .digest('hex');
  return { t, sig, header: `t=${t},v1=${sig}` };
}

module.exports = { validate, sign, X_ID, IG_ID };
