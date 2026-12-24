#!/usr/bin/env node
// ABOUTME: Read-only CLI for the Google Search Console API: OAuth or service account auth,
// ABOUTME: performance queries with paging, URL inspection, and sitemap status. Used by the search-console skill.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash, createHmac, createSign, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const BASE = process.env.GSC_BASE_URL || 'https://searchconsole.googleapis.com';
const PASS_PATH = process.env.GSC_PASS_PATH || 'seo/search-console';
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
// Nothing listens here. The user copies the address from the browser, so login works on remote machines.
const REDIRECT_URI = 'http://127.0.0.1:8085/';
const PAGE_SIZE = 25_000;
// Final data arrives about three days late.
const DATA_DELAY_DAYS = 3;
const QUOTA_REASONS = ['quotaExceeded', 'rateLimitExceeded', 'userRateLimitExceeded', 'dailyLimitExceeded'];

const USAGE = `Usage:
  gsc.mjs sites
  gsc.mjs query <site> [payload] [--days <n>] [--all]
                                 payload: inline JSON object, @file.json, '-' for stdin, omitted = {}
                                 --days: range length when the payload has no dates (default 28)
                                 --all: fetch every page of rows
  gsc.mjs inspect <site> <url>... one JSON line for each URL
  gsc.mjs sitemaps <site>
  gsc.mjs login <client.json>    print the sign-in link for an OAuth desktop client
  gsc.mjs login <client.json> <address>
                                 save the sign-in; <address> is where the browser ends, or - for stdin
<site> is the exact property: sc-domain:example.com or https://www.example.com/
Exit codes: 0 ok · 2 usage · 3 auth/permission · 4 quota · 5 API or network error`;

function die(code, msg) {
  process.stderr.write(`error: ${msg}\n`);
  process.exit(code);
}

function loadKey() {
  let text;
  const file = process.env.GSC_KEY_FILE;
  try {
    text = file
      ? readFileSync(file, 'utf8')
      : execFileSync('pass', ['show', PASS_PATH], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    die(3, file
      ? `cannot read GSC_KEY_FILE (${file})`
      : `no credentials. Run login, or see Setup in SKILL.md (pass entry: ${PASS_PATH})`);
  }
  let key;
  try {
    key = JSON.parse(text);
  } catch {
    die(3, 'the stored credentials are not valid JSON');
  }
  const fields = key.type === 'authorized_user'
    ? ['client_id', 'client_secret', 'refresh_token', 'token_uri']
    : ['client_email', 'private_key', 'token_uri'];
  const missing = fields.filter((field) => !key[field]);
  if (missing.length) die(3, `the stored credentials have no ${missing.join(', ')}`);
  return key;
}

function saveKey(key) {
  const text = `${JSON.stringify(key, null, 2)}\n`;
  const file = process.env.GSC_KEY_FILE;
  try {
    if (file) writeFileSync(file, text, { mode: 0o600 });
    else execFileSync('pass', ['insert', '-m', '-f', PASS_PATH], { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
  } catch {
    die(3, `cannot save the credentials to ${file || `pass entry ${PASS_PATH}`}`);
  }
  return file || `pass entry ${PASS_PATH}`;
}

async function request(url, options) {
  let res;
  let text;
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(120_000) });
    text = await res.text();
  } catch (e) {
    die(5, `request to ${new URL(url).host} failed: ${e.cause?.message || e.message}`);
  }
  try {
    return { status: res.status, json: JSON.parse(text) };
  } catch {
    die(5, `non-JSON response from ${new URL(url).host} (HTTP ${res.status})`);
  }
}

function signedAssertion(key) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const claims = { iss: key.client_email, scope: SCOPE, aud: key.token_uri, iat: now, exp: now + 3600 };
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(claims)}`;
  try {
    return `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url')}`;
  } catch {
    die(3, 'cannot sign with the private_key in the service account key');
  }
}

async function requestToken(tokenUri, params) {
  const { status, json } = await request(tokenUri, { method: 'POST', body: new URLSearchParams(params) });
  if (!json.access_token) {
    const hint = params.grant_type === 'refresh_token' && json.error === 'invalid_grant' ? '. Run login again' : '';
    die(3, `Google rejected the credentials (HTTP ${status}): ${json.error_description || json.error || 'no access token'}${hint}`);
  }
  return json;
}

async function accessToken(key) {
  const params = key.type === 'authorized_user'
    ? { grant_type: 'refresh_token', client_id: key.client_id, client_secret: key.client_secret, refresh_token: key.refresh_token }
    : { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: signedAssertion(key) };
  return (await requestToken(key.token_uri, params)).access_token;
}

async function connect(key = loadKey()) {
  const token = await accessToken(key);
  return async (path, body) => {
    const { status, json } = await request(`${BASE}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    if (status >= 200 && status < 300) return json;
    const message = json.error?.message || `HTTP ${status}`;
    const quota = status === 429 || json.error?.errors?.some((e) => QUOTA_REASONS.includes(e.reason));
    if (quota) die(4, `quota exceeded: ${message}`);
    if (status === 401 || status === 403) die(3, `${message} (${key.client_email ? `service account: ${key.client_email}` : 'signed in with OAuth'})`);
    die(5, `HTTP ${status}: ${message}`);
  };
}

function readPayload(arg) {
  if (!arg) return {};
  let payload;
  try {
    const text = arg === '-' ? readFileSync(0, 'utf8') : arg.startsWith('@') ? readFileSync(arg.slice(1), 'utf8') : arg;
    payload = JSON.parse(text);
  } catch (e) {
    die(2, `cannot read the payload: ${e.message}`);
  }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) die(2, 'the payload must be a JSON object');
  return payload;
}

// Search Console dates are in Pacific time.
function defaultRange(days) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new Date());
  const shift = (n) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - n);
    return date.toISOString().slice(0, 10);
  };
  return { startDate: shift(DATA_DELAY_DAYS + days - 1), endDate: shift(DATA_DELAY_DAYS) };
}

const sitePath = (site) => `/webmasters/v3/sites/${encodeURIComponent(site)}`;
const print = (json) => console.log(JSON.stringify(json, null, 2));

async function cmdSites() {
  const key = loadKey();
  const result = await (await connect(key))('/webmasters/v3/sites');
  if (!result.siteEntry?.length) {
    process.stderr.write(`# no properties. ${key.client_email
      ? `In Search Console, add ${key.client_email} as a user of each property`
      : 'The Google account that signed in has no access to a property'}\n`);
  }
  print(result);
}

async function cmdQuery(site, payloadArg, flags) {
  const payload = readPayload(payloadArg);
  const days = Number(flags.days ?? 28);
  if (!Number.isInteger(days) || days < 1) die(2, '--days must be a positive integer');
  if (Boolean(payload.startDate) !== Boolean(payload.endDate)) die(2, 'set both startDate and endDate, or neither');
  if (payload.startDate && flags.days) die(2, 'use --days or payload dates, not both');
  if (flags.all && (payload.rowLimit || payload.startRow)) die(2, '--all sets rowLimit and startRow; remove them from the payload');

  const body = { ...(payload.startDate ? {} : defaultRange(days)), ...payload };
  const path = `${sitePath(site)}/searchAnalytics/query`;
  const api = await connect();
  let result;
  if (flags.all) {
    const rows = [];
    let page;
    do {
      page = await api(path, { ...body, rowLimit: PAGE_SIZE, startRow: rows.length });
      result ??= page;
      for (const row of page.rows ?? []) rows.push(row);
    } while (page.rows?.length);
    result = { ...result, rows };
  } else {
    result = await api(path, body);
  }
  const count = result.rows?.length ?? 0;
  process.stderr.write(`# ${body.startDate} to ${body.endDate} · ${count} rows\n`);
  if (!flags.all && count === (body.rowLimit ?? 1000)) process.stderr.write('# row limit reached; more rows can exist (use --all)\n');
  print(result);
}

async function cmdInspect(site, urls) {
  const api = await connect();
  // Print each result at once, so an error on a later URL does not lose the earlier ones.
  for (const url of urls) {
    const { inspectionResult } = await api('/v1/urlInspection/index:inspect', { siteUrl: site, inspectionUrl: url });
    console.log(JSON.stringify({ url, ...inspectionResult }));
  }
}

async function cmdLogin(clientFile, address) {
  let client;
  try {
    client = JSON.parse(readFileSync(clientFile, 'utf8')).installed;
  } catch (e) {
    die(2, `cannot read the OAuth client: ${e.message}`);
  }
  if (!client?.client_id || !client.client_secret || !client.auth_uri || !client.token_uri) {
    die(2, 'the file must be the JSON of an OAuth client of type "Desktop app"');
  }
  // The PKCE verifier comes from the state and the client secret, so no file is needed between the two steps.
  const verifierFor = (state) => createHmac('sha256', client.client_secret).update(state).digest('base64url');

  if (!address) {
    const state = randomBytes(24).toString('base64url');
    const url = new URL(client.auth_uri);
    url.search = new URLSearchParams({
      client_id: client.client_id,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      scope: SCOPE,
      access_type: 'offline',
      prompt: 'consent',
      state,
      code_challenge: createHash('sha256').update(verifierFor(state)).digest('base64url'),
      code_challenge_method: 'S256',
    });
    console.log(url.href);
    process.stderr.write('# Open the link and approve. The browser then fails to load a 127.0.0.1 page. Copy that full address and pass it to login.\n');
    return;
  }

  let params;
  try {
    params = new URL((address === '-' ? readFileSync(0, 'utf8') : address).trim()).searchParams;
  } catch {
    die(2, 'the address must be the full URL from the browser');
  }
  if (params.get('error')) die(3, `Google did not approve the sign-in: ${params.get('error')}`);
  if (!params.get('code') || !params.get('state')) die(2, 'the address has no code and state');
  const token = await requestToken(client.token_uri, {
    grant_type: 'authorization_code',
    code: params.get('code'),
    code_verifier: verifierFor(params.get('state')),
    client_id: client.client_id,
    client_secret: client.client_secret,
    redirect_uri: REDIRECT_URI,
  });
  if (!token.refresh_token) die(3, 'Google sent no refresh token');
  const saved = saveKey({
    type: 'authorized_user',
    client_id: client.client_id,
    client_secret: client.client_secret,
    refresh_token: token.refresh_token,
    token_uri: client.token_uri,
  });
  console.log(`saved to ${saved}`);
}

let args;
try {
  args = parseArgs({ allowPositionals: true, options: { days: { type: 'string' }, all: { type: 'boolean' }, help: { type: 'boolean', short: 'h' } } });
} catch (e) {
  die(2, `${e.message}\n${USAGE}`);
}
const { values: flags, positionals: [cmd, site, ...rest] } = args;

if (flags.help) {
  console.log(USAGE);
} else if ((flags.days || flags.all) && cmd !== 'query') {
  die(2, `--days and --all apply only to query\n${USAGE}`);
} else if (cmd === 'sites' && !site) {
  await cmdSites();
} else if (cmd === 'query' && site && rest.length <= 1) {
  await cmdQuery(site, rest[0], flags);
} else if (cmd === 'inspect' && site && rest.length) {
  await cmdInspect(site, rest);
} else if (cmd === 'sitemaps' && site && !rest.length) {
  print(await (await connect())(`${sitePath(site)}/sitemaps`));
} else if (cmd === 'login' && site && rest.length <= 1) {
  await cmdLogin(site, rest[0]);
} else {
  die(2, `invalid command or arguments\n${USAGE}`);
}
