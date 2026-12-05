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
  formatEvaluateResponse
} from './worker.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));

async function loadLocalEnv() {
  try {
    const contents = await readFile(join(ROOT, '.env'), 'utf8');
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]] !== undefined) continue;
      let value = match[2];
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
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
const API_URL = (process.env.OPENAI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai').replace(/\/$/, '');
const MODEL = process.env.GEMINI_MODEL || process.env.OPENAI_MODEL || 'gemini-3.5-flash-lite';
const MAX_BODY = 12_000_000;
const WINDOW_MS = 60_000;
const RATE_LIMIT = 24;
const hits = new Map();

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

function rateLimited(req) {
  const key = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(time => now - time < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > RATE_LIMIT;
}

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

async function callAI(messages, jsonMode = false) {
  if (!API_KEY) throw new HttpError(503, 'ai_not_configured');
  const response = await fetch(`${API_URL}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      messages,
      temperature: 0.2,
      max_tokens: 900,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {})
    }),
    signal: AbortSignal.timeout(35_000)
  });
  if (!response.ok) {
    const error = await response.text().catch(() => '');
    console.error('AI provider error:', response.status, error.slice(0, 400));
    throw new HttpError(502, 'ai_provider_error');
  }
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new HttpError(502, 'empty_ai_response');
  return content.trim();
}

async function callAIWithMedia(messages, attachments) {
  if (!API_KEY) throw new HttpError(503, 'ai_not_configured');
  const model = encodeURIComponent(MODEL);
  const text = messages.map(message => `${message.role.toUpperCase()}: ${message.content}`).join('\n\n');
  const parts = [{ text }, ...attachments.map(item => ({ inlineData: { mimeType: item.mimeType, data: item.data } }))];
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, maxOutputTokens: 1100, responseMimeType: 'application/json' } }),
    signal: AbortSignal.timeout(35_000)
  });
  if (!response.ok) { console.error('Gemini multimodal request failed with status', response.status); throw new HttpError(502, 'ai_provider_error'); }
  const data = await response.json();
  const content = data?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
  if (!content) throw new HttpError(502, 'empty_ai_response');
  return content;
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return json(res, 200, { configured: Boolean(API_KEY), model: MODEL });
  }
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    const html = await readFile(join(ROOT, 'index.html'));
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'content-length': Buffer.byteLength(html),
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    });
    return res.end(html);
  }
  if (req.method === 'GET' && url.pathname === '/api-config.js') {
    const config = await readFile(join(ROOT, 'api-config.js'));
    res.writeHead(200, {
      'content-type': 'text/javascript; charset=utf-8',
      'content-length': Buffer.byteLength(config),
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    });
    return res.end(config);
  }
  if (req.method === 'GET' && ['/service-worker.js', '/ScamSathi-share.svg'].includes(url.pathname)) {
    const filename = url.pathname.slice(1);
    const content = await readFile(join(ROOT, filename));
    const type = filename.endsWith('.svg') ? 'image/svg+xml' : 'text/javascript; charset=utf-8';
    res.writeHead(200, {
      'content-type': type,
      'content-length': Buffer.byteLength(content),
      'cache-control': 'no-cache',
      'x-content-type-options': 'nosniff'
    });
    return res.end(content);
  }
  if (!url.pathname.startsWith('/api/')) return json(res, 404, { error: 'not_found' });
  if (!['POST'].includes(req.method)) return json(res, 405, { error: 'method_not_allowed' });
  if (rateLimited(req)) return json(res, 429, { error: 'rate_limited' });

  const body = await readBody(req);

  if (url.pathname === '/api/analyze') {
    const { language, clarifications, messages, attachments } = buildAnalyzeRequest(body);
    const output = attachments.length ? await callAIWithMedia(messages, attachments) : await callAI(messages, true);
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
    const code = status >= 500 ? (error?.code || 'request_failed') : (error?.code || 'invalid_request');
    if (status >= 500) console.error('Request failed:', error.message);
    json(res, status, { error: code });
  }
});

server.listen(PORT, () => console.log(`PromptWars is running at http://localhost:${PORT}`));
