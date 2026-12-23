#!/usr/bin/env node
// ABOUTME: Thin CLI for the DataForSEO API: auth (env / .env / pass), request envelope,
// ABOUTME: error decoding, cost reporting, and standard-task polling. Used by the dataforseo skill.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';

const BASE = process.env.DATAFORSEO_BASE_URL || 'https://api.dataforseo.com';
const PASS_PATH = process.env.DATAFORSEO_PASS_PATH || 'seo/dataforseo';

const USAGE = `Usage:
  dfs.mjs balance
  dfs.mjs call <path> [payload]        payload: inline JSON object, @file.json, '-' for stdin, omitted = {}
                                      a literal JSON array is sent as-is
  dfs.mjs run <path> [payload] [--timeout <sec>] [--get <template>]
                                      task_post -> poll tasks_ready -> task_get/{id}
                                      default get template: /v3/<api>/task_get/{id}
Exit codes: 0 ok · 2 usage · 3 auth/account not verified · 4 balance exhausted · 5 task error/timeout`;

function die(code, msg) {
  process.stderr.write(`error: ${msg}\n`);
  process.exit(code);
}

function loadEnvFile(start) {
  const roots = [];
  let dir = start;
  for (let i = 0; i < 6; i++) {
    roots.push(dir);
    const next = dirname(dir);
    if (next === dir) break;
    dir = next;
  }
  roots.push(homedir());
  for (const d of roots) {
    const p = join(d, '.env');
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^\s*(DATAFORSEO_[A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
    return p;
  }
  return null;
}

function fromPass() {
  let out;
  try {
    out = execFileSync('pass', ['show', PASS_PATH], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return {};
  }
  const fields = {};
  for (const line of out.split('\n')) {
    const m = line.match(/^\s*(api-login|login|pass|password|base64)\s*:\s*(.+?)\s*$/i);
    if (m) fields[m[1].toLowerCase()] = m[2];
  }
  return fields;
}

function authHeader() {
  loadEnvFile(process.cwd());
  if (process.env.DATAFORSEO_AUTH) return `Basic ${process.env.DATAFORSEO_AUTH}`;
  if (process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD) return basic(process.env.DATAFORSEO_LOGIN, process.env.DATAFORSEO_PASSWORD);
  const p = fromPass();
  if (p.base64) return `Basic ${p.base64}`;
  const login = p['api-login'] || p.login;
  const pass = p.pass || p.password;
  if (login && pass) return basic(login, pass);
  die(3, 'DataForSEO credentials not found. Set DATAFORSEO_AUTH (base64) or DATAFORSEO_LOGIN+DATAFORSEO_PASSWORD in env/.env, or store api-login/pass/base64 lines in `pass show ' + PASS_PATH + '`.');
}

function basic(login, pass) {
  return `Basic ${Buffer.from(`${login}:${pass}`).toString('base64')}`;
}

// POST one request; check BOTH the top-level and per-task status codes.
// DataForSEO can answer 20000 top-level while the task itself failed (e.g. 40200).
// GET-only endpoints: task collection endpoints take no POST body.
function autoMethod(path) {
  return path.endsWith('/tasks_ready') || path.includes('/task_get/') || path === '/v3/appendix/user_data' ? 'GET' : 'POST';
}

async function api(path, body, method) {
  method = method || autoMethod(path);
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (e) {
    die(5, `request to ${path} failed: ${e.message}`);
  }
  let json;
  try {
    json = await res.json();
  } catch {
    die(5, `non-JSON response from ${path} (HTTP ${res.status})`);
  }
  const top = json.status_code;
  const task = json.tasks?.[0]?.status_code;
  const msg = json.tasks?.[0]?.status_message;
  const ok = (c) => c >= 20000 && c < 30000;
  if (top === 40104 || task === 40104) die(3, 'account not verified (40104). Verify the account at https://app.dataforseo.com/ and re-run.');
  if (top === 40200 || task === 40200) die(4, 'balance/credits exhausted (40200). Top up at https://app.dataforseo.com/.');
  if (top === 40101 || res.status === 401) die(3, 'authentication failed (40101). Check the login/password or base64 value.');
  if (top && !ok(top)) die(5, `${path}: top-level ${top} ${json.status_message}`);
  if (task && !ok(task)) die(5, `${path}: task ${task} ${msg || ''}`.trim());
  if (typeof json.cost === 'number') process.stderr.write(`# cost: $${json.cost.toFixed(4)}\n`);
  return json;
}

function normalizePath(p) {
  if (!p) die(2, 'missing path.\n' + USAGE);
  if (!p.startsWith('/')) p = '/' + p;
  if (!p.startsWith('/v3/')) p = '/v3' + p;
  return p;
}

async function readPayload(arg) {
  if (arg === undefined || arg === '') return {};
  if (arg === '@-') arg = '-';
  let text;
  if (arg === '-') {
    text = readFileSync(0, 'utf8');
  } else if (arg.startsWith('@')) {
    text = readFileSync(arg.slice(1), 'utf8');
  } else {
    text = arg;
  }
  try {
    return JSON.parse(text);
  } catch (e) {
    die(2, `payload is not valid JSON: ${e.message}`);
  }
}

function wrap(payload) {
  return Array.isArray(payload) ? payload : [payload];
}

async function cmdBalance() {
  const json = await api('/v3/appendix/user_data', []);
  const r = json.tasks?.[0]?.result?.[0];
  if (!r) die(5, 'unexpected user_data response');
  console.log(`balance: $${r.money?.balance ?? '?'} · spent total: $${r.money?.total ?? '?'} · rates/limits: use call /v3/appendix/user_data`);
}

async function cmdCall(path, payloadArg) {
  const payload = await readPayload(payloadArg);
  const json = await api(normalizePath(path), wrap(payload));
  console.log(JSON.stringify(json, null, 2));
}

function apiRoot(path) {
  const m = path.match(/^\/v3\/([^/]+)/);
  return m ? `/v3/${m[1]}` : null;
}

async function cmdRun(path, args) {
  const postPath = normalizePath(path);
  const payload = await readPayload(args.payload);
  const timeoutSec = flagNum(args.flags, '--timeout', 600);
  const root = apiRoot(postPath);
  if (!root) die(2, `cannot derive API root from ${postPath}`);
  // OnPage has no task_get: results are collected per-check, summary is the overview.
  const getTpl = flagVal(args.flags, '--get') || (root === '/v3/on_page' ? '/v3/on_page/summary/{id}' : `${root}/task_get/{id}`);
  const readyPath = `${root}/tasks_ready`;

  const posted = await api(postPath, wrap(payload));
  const id = posted.tasks?.[0]?.id;
  if (!id) die(5, `no task id in response from ${postPath}`);
  process.stderr.write(`# task ${id} posted; polling ${readyPath} every 10s (timeout ${timeoutSec}s)\n`);

  const deadline = Date.now() + timeoutSec * 1000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 10_000));
    const ready = await api(readyPath, []);
    const tasks = ready.tasks?.[0]?.result ?? [];
    const hit = Array.isArray(tasks) && tasks.some((t) => String(t.id) === String(id) || String(t.task_id) === String(id));
    if (!hit) {
      process.stderr.write('# not ready yet\n');
      continue;
    }
    const result = await api(getTpl.replace('{id}', id), [], 'GET');
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  die(5, `task ${id} not ready within ${timeoutSec}s. Collect it later: ${getTpl.replace('{id}', id)}`);
}

function splitFlags(argv) {
  const positional = [];
  const flags = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--timeout' || argv[i] === '--get') {
      flags.push(argv[i], argv[i + 1]);
      i++;
    } else {
      positional.push(argv[i]);
    }
  }
  return { positional, flags };
}

function flagNum(flags, name, dflt) {
  const i = flags.indexOf(name);
  return i !== -1 ? parseInt(flags[i + 1]) : dflt;
}

function flagVal(flags, name) {
  const i = flags.indexOf(name);
  return i !== -1 ? flags[i + 1] : null;
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'balance') {
  await cmdBalance();
} else if (cmd === 'call') {
  const { positional } = splitFlags(rest);
  await cmdCall(positional[0], positional[1]);
} else if (cmd === 'run') {
  const { positional, flags } = splitFlags(rest);
  await cmdRun(positional[0], { payload: positional[1], flags });
} else {
  die(2, cmd ? `unknown command: ${cmd}\n${USAGE}` : USAGE);
}
