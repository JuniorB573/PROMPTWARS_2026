import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  HttpError,
  requireObject,
  safeDisplay,
  parseObject,
  buildAnalyzeRequest,
  formatAnalyzeResponse,
  buildScenarioRequest,
  formatScenarioResponse,
  buildReplyRequest,
  buildEvaluateRequest,
  formatEvaluateResponse,
  DEFAULT_MODEL,
  GEMINI_OPENAI_BASE_URL,
  buildChatBody,
  extractChatText,
  geminiMediaUrl,
  buildMediaBody,
  extractMediaText
} from './worker.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));

/** Loads `KEY=value` pairs from a local `.env` file without overriding real env vars. */
async function loadLocalEnv() {
  try {
    const contents = await readFile(join(ROOT, '.env'), 'utf8');
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]] !== undefined) continue;
      let value = match[2];
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

await loadLocalEnv();
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
const API_URL = (process.env.OPENAI_BASE_URL || GEMINI_OPENAI_BASE_URL).replace(/\/$/, '');
const MODEL = process.env.GEMINI_MODEL || process.env.OPENAI_MODEL || DEFAULT_MODEL;
/** Largest accepted JSON request body, in bytes. */
const MAX_BODY = 12_000_000;
/** Rate-limit window and number of API requests allowed per IP within it. */
const WINDOW_MS = 60_000;
const RATE_LIMIT = 24;
/** Timeout for provider calls, in milliseconds. */
const AI_TIMEOUT_MS = 35_000;
const hits = new Map();

/** Sends a JSON response with safe default headers. */
function json(res, status, value) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  res.end(body);
}

/** Sliding-window, in-memory rate limit per client IP. */
function rateLimited(req) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(time => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > RATE_LIMIT;
}

/** Reads and parses a size-limited JSON request body. */
async function readBody(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (Buffer.byteLength(raw) > MAX_BODY) throw new HttpError(413, 'body_too_large');
  }
  try {
    return requireObject(JSON.parse(raw || '{}'));
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'invalid_json');
  }
}

/** Calls the OpenAI-compatible chat endpoint configured in `.env`. */
async function callAI(messages, jsonMode = false) {
  if (!API_KEY) throw new HttpError(503, 'ai_not_configured');
  const response = await fetch(`${API_URL}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(buildChatBody(MODEL, messages, jsonMode)),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS)
  });
  if (!response.ok) {
    // Never log provider response bodies; they can contain user input.
    console.error('AI provider error:', response.status);
    throw new HttpError(502, 'ai_provider_error');
  }
  return extractChatText(await response.json());
}

/** Calls Gemini's native multimodal endpoint with voice/photo attachments. */
async function callAIWithMedia(messages, attachments) {
  if (!API_KEY) throw new HttpError(503, 'ai_not_configured');
  const response = await fetch(geminiMediaUrl(MODEL), {
    method: 'POST',
    headers: { 'x-goog-api-key': API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify(buildMediaBody(messages, attachments)),
    signal: AbortSignal.timeout(AI_TIMEOUT_MS)
  });
  if (!response.ok) {
    console.error('Gemini multimodal request failed with status', response.status);
    throw new HttpError(502, 'ai_provider_error');
  }
  return extractMediaText(await response.json());
}

const JS_TYPE = 'text/javascript; charset=utf-8';

/**
 * Public files served in local mode, keyed by URL path. Only these exact paths are served,
 * so nothing else in the project folder (for example `.env`) can be requested.
 */
const STATIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8', cache: 'no-store' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8', cache: 'no-store' },
  '/api-config.js': { file: 'api-config.js', type: JS_TYPE, cache: 'no-store' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8', cache: 'no-cache' },
  '/i18n.js': { file: 'i18n.js', type: JS_TYPE, cache: 'no-cache' },
  '/app.js': { file: 'app.js', type: JS_TYPE, cache: 'no-cache' },
  '/service-worker.js': { file: 'service-worker.js', type: JS_TYPE, cache: 'no-cache' },
  '/ScamSathi-share.svg': { file: 'ScamSathi-share.svg', type: 'image/svg+xml', cache: 'no-cache' }
};

/** Sends one allowlisted static file with safe default headers. */
async function sendStatic(res, { file, type, cache }) {
  const content = await readFile(join(ROOT, file));
  res.writeHead(200, {
    'content-type': type,
    'content-length': Buffer.byteLength(content),
    'cache-control': cache,
    'x-content-type-options': 'nosniff'
  });
  res.end(content);
}

/** Routes one local request to a static file or an allowlisted AI operation. */
async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return json(res, 200, { configured: Boolean(API_KEY), model: MODEL });
  }
  const staticFile = req.method === 'GET' ? STATIC_FILES[url.pathname] : undefined;
  if (staticFile) return sendStatic(res, staticFile);
  if (!url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not_found' });
  if (req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
  if (rateLimited(req)) return json(res, 429, { error: 'rate_limited' });

  const body = await readBody(req);

  if (url.pathname === '/api/analyze') {
    const { language, clarifications, messages, attachments } = buildAnalyzeRequest(body);
    const output = attachments.length
      ? await callAIWithMedia(messages, attachments)
      : await callAI(messages, true);
    const result = parseObject(output);
    return json(res, 200, formatAnalyzeResponse(result, language, clarifications));
  }

  if (url.pathname === '/api/scenario') {
    const { language, messages } = buildScenarioRequest(body);
    const result = parseObject(await callAI(messages, true));
    return json(res, 200, formatScenarioResponse(result, language));
  }

  if (url.pathname === '/api/reply') {
    const { messages } = buildReplyRequest(body);
    const message = safeDisplay(await callAI(messages, false), 650);
    if (!message) throw new HttpError(502, 'empty_ai_response');
    return json(res, 200, { message });
  }

  if (url.pathname === '/api/evaluate') {
    const { messages } = buildEvaluateRequest(body);
    const result = parseObject(await callAI(messages, true));
    return json(res, 200, formatEvaluateResponse(result));
  }

  return json(res, 404, { error: 'not_found' });
}

const server = http.createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (error) {
    const status = Number(error?.status) || 500;
    const code = status >= 500 ? error?.code || 'request_failed' : error?.code || 'invalid_request';
    if (status >= 500) console.error('Request failed:', error.message);
    json(res, status, { error: code });
  }
});

server.listen(PORT, () => console.log(`PromptWars is running at http://localhost:${PORT}`));
