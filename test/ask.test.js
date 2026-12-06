'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const { validate, sign } = require('../lib/ask-payload');

const DUMMY_SECRET = 'test-webhook-secret-do-not-use';

test('validate accepts x status ids and instagram row numbers', () => {
  const x = validate({
    platform: 'x',
    id: '1998877665544332211',
    author: '@foo (Foo)',
    summary: 'hello',
    url: 'https://x.com/foo/status/1998877665544332211',
  });
  assert.equal(x.error, undefined);
  assert.equal(x.payload.platform, 'x');
  assert.equal(x.payload.id, '1998877665544332211');
  assert.equal(x.rawBody, JSON.stringify(x.payload));

  const ig = validate({ platform: 'instagram', id: 32, author: 'creator', summary: 'note', url: 'https://www.instagram.com/p/abc/' });
  assert.equal(ig.error, undefined);
  assert.equal(ig.payload.id, '32');
  assert.equal(ig.payload.platform, 'instagram');
  assert.deepEqual(ig.payload.session, {
    driver: 't3-code-mcp',
    model: 'gemini-4-neon',
    effort: 'medium',
  });
  assert.match(ig.payload.instructions, /T3 Code MCP/);
  assert.match(ig.payload.instructions, /Gemini 4 Neon on medium effort/);
  assert.match(ig.payload.instructions, /https:\/\/www\.instagram\.com\/p\/abc\//);
});

test('validate allows custom instructions and session overrides', () => {
  const r = validate({
    platform: 'x',
    id: '99',
    author: '@dev',
    summary: 'cool tool',
    url: 'https://x.com/dev/status/99',
    session: { effort: 'high' },
    instructions: 'Custom prompt',
  });
  assert.equal(r.error, undefined);
  assert.deepEqual(r.payload.session, {
    driver: 't3-code-mcp',
    model: 'gemini-4-neon',
    effort: 'high',
  });
  assert.equal(r.payload.instructions, 'Custom prompt');
});

test('validate rejects bad platform and ids with 400', () => {
  const cases = [
    { platform: 'twitter', id: '1' },
    { platform: 'x', id: 'abc' },
    { platform: 'x', id: '' },
    { platform: 'x', id: '12a' },
    { platform: 'instagram', id: '0' },
    { platform: 'instagram', id: '-3' },
    { platform: 'instagram', id: '3.14' },
    { platform: 'instagram', id: '01' },
    { platform: 'instagram', id: 'n' },
    null,
    'x',
  ];
  for (const input of cases) {
    const r = validate(input);
    assert.equal(r.status, 400, `expected 400 for ${JSON.stringify(input)}`);
    assert.ok(r.error);
    assert.equal(r.rawBody, undefined);
  }
});

test('test:true is included only when strictly true', () => {
  const withTest = validate({ platform: 'x', id: '1', test: true });
  assert.equal(withTest.payload.test, true);
  assert.match(withTest.rawBody, /"test":true/);

  const without = validate({ platform: 'x', id: '1', test: 'true' });
  assert.equal(without.payload.test, undefined);
  assert.equal(without.rawBody.includes('test'), false);
});

test('HMAC-SHA256 signature uses dummy secret over t.rawBody and exact bytes sent', () => {
  const { rawBody } = validate({
    platform: 'instagram',
    id: '7',
    author: 'a',
    summary: 's',
    url: 'https://example.com',
    test: true,
  });
  const t = 1736000000;
  const signed = sign(rawBody, DUMMY_SECRET, t);
  const expected = crypto
    .createHmac('sha256', DUMMY_SECRET)
    .update(`${t}.${rawBody}`, 'utf8')
    .digest('hex');
  assert.equal(signed.sig, expected);
  assert.equal(signed.header, `t=${t},v1=${expected}`);
  // The body that would be POSTed is exactly rawBody (utf8 bytes).
  assert.deepEqual(Buffer.from(rawBody, 'utf8'), Buffer.from(JSON.stringify(JSON.parse(rawBody)), 'utf8'));
});

test('handler signs with env secret, forwards exact rawBody, and returns upstream status', async () => {
  const seen = {};
  const upstream = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      seen.method = req.method;
      seen.headers = req.headers;
      seen.raw = Buffer.concat(chunks).toString('utf8');
      res.writeHead(202, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ received: true, secret: 'should-not-be-forwarded' }));
    });
  });
  await new Promise((r) => upstream.listen(0, '127.0.0.1', r));
  const { port } = upstream.address();

  const prevUrl = process.env.SAVED_ITEMS_WEBHOOK_URL;
  const prevSecret = process.env.SAVED_ITEMS_WEBHOOK_SECRET;
  process.env.SAVED_ITEMS_WEBHOOK_URL = `http://127.0.0.1:${port}/hook`;
  process.env.SAVED_ITEMS_WEBHOOK_SECRET = DUMMY_SECRET;

  const handler = require('../api/ask');
  const payload = { platform: 'x', id: '42', author: '@a', summary: 'sum', url: 'https://x.com/a/status/42' };
  const { rawBody } = validate(payload);

  const { statusCode, body } = await invoke(handler, { method: 'POST', body: payload });
  assert.equal(statusCode, 202);
  assert.deepEqual(JSON.parse(body), { ok: true, status: 202 });
  assert.equal(JSON.parse(body).secret, undefined);
  assert.equal(body.includes('should-not-be-forwarded'), false);
  assert.equal(seen.method, 'POST');
  assert.equal(seen.raw, rawBody);
  assert.equal(seen.headers['content-type'], 'application/json');
  const hdr = seen.headers['x-saved-items-signature'];
  const m = /^t=(\d+),v1=([0-9a-f]+)$/.exec(hdr);
  assert.ok(m, `bad signature header: ${hdr}`);
  const expected = crypto.createHmac('sha256', DUMMY_SECRET).update(`${m[1]}.${seen.raw}`, 'utf8').digest('hex');
  assert.equal(m[2], expected);

  // 405 on GET
  const get = await invoke(handler, { method: 'GET' });
  assert.equal(get.statusCode, 405);

  // 400 on bad id
  const bad = await invoke(handler, { method: 'POST', body: { platform: 'instagram', id: '0' } });
  assert.equal(bad.statusCode, 400);

  process.env.SAVED_ITEMS_WEBHOOK_URL = prevUrl;
  process.env.SAVED_ITEMS_WEBHOOK_SECRET = prevSecret;
  await new Promise((r) => upstream.close(r));
});

function invoke(handler, { method, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = {
      method,
      body: body === undefined ? undefined : body,
      on() { return req; },
    };
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      end(s) { resolve({ statusCode: this.statusCode, body: s || '', headers: this.headers }); },
    };
    Promise.resolve(handler(req, res)).catch(reject);
  });
}
