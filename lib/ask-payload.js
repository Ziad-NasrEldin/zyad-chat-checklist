'use strict';

const crypto = require('crypto');

const X_ID = /^\d+$/;
const IG_ID = /^[1-9]\d*$/;

const DEFAULT_SESSION = Object.freeze({
  driver: 't3-code-mcp',
  model: 'gemini-4-neon',
  effort: 'medium',
});

function buildDefaultInstructions(item) {
  const source = item.platform === 'x' ? 'X post' : 'Instagram post';
  return [
    'Use the T3 Code MCP to start a new session using Gemini 4 Neon on medium effort.',
    `Inspect the full contents of this saved ${source} (open the link, review any referenced code, repo, guide, or media), understand what it shows or builds, and implement or prototype it.`,
    '',
    `Platform: ${item.platform}`,
    `Author: ${item.author || 'Unknown'}`,
    `URL: ${item.url || 'None'}`,
    `Summary: ${item.summary || 'None'}`,
  ].join('\n');
}

function normalizeSession(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ...DEFAULT_SESSION };
  }
  return {
    driver: typeof input.driver === 'string' && input.driver.trim() ? input.driver.trim() : DEFAULT_SESSION.driver,
    model: typeof input.model === 'string' && input.model.trim() ? input.model.trim() : DEFAULT_SESSION.model,
    effort: typeof input.effort === 'string' && input.effort.trim() ? input.effort.trim() : DEFAULT_SESSION.effort,
  };
}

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
  const base = {
    platform,
    id,
    author: input.author == null ? '' : String(input.author),
    summary: input.summary == null ? '' : String(input.summary),
    url: input.url == null ? '' : String(input.url),
  };
  const customInstructions = typeof input.instructions === 'string' ? input.instructions.trim() : '';
  const payload = {
    ...base,
    session: normalizeSession(input.session),
    instructions: customInstructions || buildDefaultInstructions(base),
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

module.exports = { validate, sign, buildDefaultInstructions, DEFAULT_SESSION, X_ID, IG_ID };
