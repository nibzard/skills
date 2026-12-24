// ABOUTME: Tests for gsc.mjs. They run the real CLI against a local HTTP server that stands in for Google.
// ABOUTME: Run with: node --test skills/search-console/scripts/gsc.test.mjs
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash, generateKeyPairSync, createVerify } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('./gsc.mjs', import.meta.url));
const SITE = 'sc-domain:example.com';
const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

let server, base, dir, keyFile, clientFile, requests, reply, tokenReply;

before(async () => {
  server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const call = { method: req.method, url: req.url, auth: req.headers.authorization, body };
    let out;
    if (req.url === '/token') {
      call.assertion = new URLSearchParams(body).get('assertion');
      out = tokenReply;
    } else {
      out = reply(call);
    }
    requests.push(call);
    res.writeHead(out.status ?? 200, { 'Content-Type': 'application/json' });
    res.end(out.raw ?? JSON.stringify(out.json));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  dir = mkdtempSync(join(tmpdir(), 'gsc-test-'));
  keyFile = join(dir, 'key.json');
  writeFileSync(keyFile, JSON.stringify({ client_email: 'bot@example.test', private_key: privateKey, token_uri: `${base}/token` }));
  clientFile = join(dir, 'client.json');
  writeFileSync(clientFile, JSON.stringify({ installed: { client_id: 'id', client_secret: 'secret', auth_uri: 'https://accounts.example.test/auth', token_uri: `${base}/token` } }));
});

after(() => {
  server.close();
  rmSync(dir, { recursive: true });
});

beforeEach(() => {
  requests = [];
  tokenReply = { json: { access_token: 'test-token' } };
  reply = () => ({ json: {} });
});

const run = (...args) => runWith({}, ...args);

function runWith(env, ...args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, GSC_BASE_URL: base, GSC_KEY_FILE: keyFile, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

const apiCalls = () => requests.filter((r) => r.url !== '/token');

test('signs a read-only JWT and sends the access token', async () => {
  reply = () => ({ json: { siteEntry: [{ siteUrl: SITE }] } });
  const { code, stdout, stderr } = await run('sites');
  assert.equal(code, 0);
  assert.equal(stderr, '');
  assert.equal(JSON.parse(stdout).siteEntry[0].siteUrl, SITE);
  const [header, claims, signature] = requests[0].assertion.split('.');
  assert.ok(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, signature, 'base64url'));
  const decoded = JSON.parse(Buffer.from(claims, 'base64url'));
  assert.equal(decoded.scope, 'https://www.googleapis.com/auth/webmasters.readonly');
  assert.equal(decoded.iss, 'bot@example.test');
  assert.equal(apiCalls()[0].auth, 'Bearer test-token');
});

test('sites explains an empty property list', async () => {
  const { code, stdout, stderr } = await run('sites');
  assert.equal(code, 0);
  assert.deepEqual(JSON.parse(stdout), {});
  assert.match(stderr, /no properties\. .*bot@example\.test/);
});

test('query encodes the property and fills an inclusive date range', async () => {
  const { code, stderr } = await run('query', 'https://www.example.com/', '{"dimensions":["page"]}', '--days', '7');
  assert.equal(code, 0);
  assert.match(stderr, /0 rows/);
  const [call] = apiCalls();
  assert.equal(call.url, '/webmasters/v3/sites/https%3A%2F%2Fwww.example.com%2F/searchAnalytics/query');
  const body = JSON.parse(call.body);
  assert.deepEqual(body.dimensions, ['page']);
  assert.equal((Date.parse(body.endDate) - Date.parse(body.startDate)) / 86_400_000, 6);
});

test('query keeps payload dates and scope', async () => {
  const payload = { startDate: '2026-11-01', endDate: '2026-11-30', scope: 'generativeAi' };
  await run('query', SITE, JSON.stringify(payload));
  assert.deepEqual(JSON.parse(apiCalls()[0].body), payload);
});

test('query --all joins pages until an empty page', async () => {
  reply = ({ body }) => {
    const { startRow } = JSON.parse(body);
    const length = { 0: 25_000, 25_000: 2 }[startRow] ?? 0;
    return { json: { responseAggregationType: 'byPage', rows: Array.from({ length }, (_, i) => ({ keys: [startRow + i] })) } };
  };
  const { code, stdout } = await run('query', SITE, '--all');
  assert.equal(code, 0);
  const result = JSON.parse(stdout);
  assert.equal(result.rows.length, 25_002);
  assert.equal(result.rows.at(-1).keys[0], 25_001);
  assert.equal(result.responseAggregationType, 'byPage');
  assert.equal(apiCalls().length, 3);
});

test('query warns when the row limit is reached', async () => {
  reply = () => ({ json: { rows: [{}, {}] } });
  const { stderr } = await run('query', SITE, '{"rowLimit":2}');
  assert.match(stderr, /row limit reached/);
});

test('inspect keeps earlier results when a later URL fails', async () => {
  reply = ({ body }) => (JSON.parse(body).inspectionUrl.endsWith('/bad')
    ? { status: 400, json: { error: { message: 'invalid URL' } } }
    : { json: { inspectionResult: { indexStatusResult: { verdict: 'PASS' } } } });
  const { code, stdout, stderr } = await run('inspect', SITE, 'https://example.com/', 'https://example.com/bad');
  assert.equal(code, 5);
  assert.deepEqual(JSON.parse(stdout), { url: 'https://example.com/', indexStatusResult: { verdict: 'PASS' } });
  assert.match(stderr, /HTTP 400: invalid URL/);
});

test('sitemaps reads the sitemap list', async () => {
  const { code } = await run('sitemaps', SITE);
  assert.equal(code, 0);
  assert.equal(apiCalls()[0].method, 'GET');
  assert.equal(apiCalls()[0].url, '/webmasters/v3/sites/sc-domain%3Aexample.com/sitemaps');
});

test('a permission error names the service account', async () => {
  reply = () => ({ status: 403, json: { error: { message: 'no permission', errors: [{ reason: 'forbidden' }] } } });
  const { code, stderr } = await run('sitemaps', SITE);
  assert.equal(code, 3);
  assert.match(stderr, /no permission \(service account: bot@example\.test\)/);
});

test('quota errors exit 4 for HTTP 429 and for a 403 quota reason', async () => {
  reply = () => ({ status: 429, json: { error: { message: 'slow down' } } });
  assert.equal((await run('sites')).code, 4);
  reply = () => ({ status: 403, json: { error: { message: 'limit', errors: [{ reason: 'quotaExceeded' }] } } });
  assert.equal((await run('sites')).code, 4);
});

test('a non-JSON response exits 5', async () => {
  reply = () => ({ status: 502, raw: '<html>' });
  const { code, stderr } = await run('sites');
  assert.equal(code, 5);
  assert.match(stderr, /non-JSON response .*HTTP 502/);
});

test('usage errors exit 2 without a request', async () => {
  const cases = [[], ['nope'], ['query'], ['inspect', SITE], ['login'], ['login', keyFile], ['login', clientFile, 'not-a-url'], ['login', clientFile, 'http://127.0.0.1:8085/'], ['sites', '--all'], ['query', SITE, '[]'], ['query', SITE, '{bad'],
    ['query', SITE, '--days', '0'], ['query', SITE, '{"startDate":"2026-11-01"}'], ['query', SITE, '{"rowLimit":5}', '--all']];
  for (const args of cases) {
    const { code, stderr } = await run(...args);
    assert.equal(code, 2, args.join(' '));
    assert.match(stderr, /^error: /);
  }
  assert.equal(requests.length, 0);
});

test('login saves a private refresh token that later commands use', async () => {
  const link = await run('login', clientFile);
  assert.equal(link.code, 0);
  const asked = new URL(link.stdout.trim()).searchParams;
  assert.equal(asked.get('scope'), 'https://www.googleapis.com/auth/webmasters.readonly');
  assert.equal(asked.get('access_type'), 'offline');
  assert.equal(requests.length, 0);

  const saved = join(dir, 'oauth.json');
  tokenReply = { json: { access_token: 'first', refresh_token: 'refresh-me' } };
  const done = await runWith({ GSC_KEY_FILE: saved }, 'login', clientFile, `${asked.get('redirect_uri')}?state=${asked.get('state')}&code=abc`);
  assert.equal(done.code, 0, done.stderr);
  assert.doesNotMatch(done.stdout + done.stderr, /refresh-me/);
  const exchange = new URLSearchParams(requests[0].body);
  assert.equal(exchange.get('code'), 'abc');
  assert.equal(createHash('sha256').update(exchange.get('code_verifier')).digest('base64url'), asked.get('code_challenge'));
  assert.equal(JSON.parse(readFileSync(saved)).refresh_token, 'refresh-me');
  assert.equal(statSync(saved).mode & 0o777, 0o600);

  tokenReply = { json: { access_token: 'second' } };
  assert.equal((await runWith({ GSC_KEY_FILE: saved }, 'sitemaps', SITE)).code, 0);
  assert.equal(new URLSearchParams(requests[1].body).get('refresh_token'), 'refresh-me');
  assert.equal(requests[2].auth, 'Bearer second');

  tokenReply = { status: 400, json: { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' } };
  const expired = await runWith({ GSC_KEY_FILE: saved }, 'sites');
  assert.equal(expired.code, 3);
  assert.match(expired.stderr, /expired or revoked.*Run login again/);
});

test('login reports a refused sign-in', async () => {
  const { code, stderr } = await run('login', clientFile, 'http://127.0.0.1:8085/?error=access_denied');
  assert.equal(code, 3);
  assert.match(stderr, /access_denied/);
  assert.equal(requests.length, 0);
});
