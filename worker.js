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
} from "./lib/guardrails.mjs";

const MAX_BODY_BYTES = 24_000;
const CHAT_COMPLETIONS_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
}

function makeHeaders(origin, env) {
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "vary": "Origin"
  };
  if (origin && allowedOrigins(env).includes(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-methods"] = "GET, POST, OPTIONS";
    headers["access-control-allow-headers"] = "Content-Type";
    headers["access-control-max-age"] = "86400";
  }
  return headers;
}

function reply(value, status, origin, env) {
  return new Response(JSON.stringify(value), { status, headers: makeHeaders(origin, env) });
}

function joinChunks(chunks, total) {
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return joined;
}

async function readJson(request) {
  const type = request.headers.get("content-type") || "";
  if (!type.toLowerCase().includes("application/json")) throw new HttpError(415, "json_required");
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY_BYTES) throw new HttpError(413, "body_too_large");
  if (!request.body) return {};
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "body_too_large");
    chunks.push(value);
  }
  const text = new TextDecoder().decode(joinChunks(chunks, size));
  try {
    return requireObject(JSON.parse(text || "{}"));
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "invalid_json");
  }
}

async function callGemini(messages, env, jsonMode = false) {
  if (!env.GEMINI_API_KEY) throw new HttpError(503, "ai_not_configured");
  let response;
  try {
    response = await fetch(CHAT_COMPLETIONS_URL, {
      method: "POST",
      headers: { authorization: `Bearer ${env.GEMINI_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        messages,
        temperature: 0.2,
        max_tokens: 900,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {})
      }),
      signal: AbortSignal.timeout(25_000)
    });
  } catch {
    throw new HttpError(502, "ai_unavailable");
  }
  if (!response.ok) {
    // Never log provider response bodies; they can contain user input.
    console.error("Gemini request failed with status", response.status);
    throw new HttpError(502, "ai_provider_error");
  }
  const data = await response.json().catch(() => null);
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new HttpError(502, "empty_ai_response");
  return content.trim();
}

async function analyze(body, env) {
  const { language, clarifications, messages } = buildAnalyzeRequest(body);
  const result = parseObject(await callGemini(messages, env, true));
  return formatAnalyzeResponse(result, language, clarifications);
}

async function scenario(body, env) {
  const { language, messages } = buildScenarioRequest(body);
  const result = parseObject(await callGemini(messages, env, true));
  return formatScenarioResponse(result, language);
}

async function characterReply(body, env) {
  const { messages } = buildReplyRequest(body);
  const message = safeDisplay(await callGemini(messages, env, false), 650);
  if (!message) throw new HttpError(502, "empty_ai_response");
  return { message };
}

async function evaluate(body, env) {
  const { messages } = buildEvaluateRequest(body);
  const result = parseObject(await callGemini(messages, env, true));
  return formatEvaluateResponse(result);
}

async function handleApi(request, env, origin) {
  const { pathname } = new URL(request.url);
  if (request.method === "GET" && pathname === "/api/status") {
    return reply({ configured: Boolean(env.GEMINI_API_KEY), model: env.GEMINI_MODEL || "gemini-3.5-flash-lite" }, 200, origin, env);
  }
  if (!["/api/analyze", "/api/scenario", "/api/reply", "/api/evaluate"].includes(pathname)) {
    return reply({ error: "not_found" }, 404, origin, env);
  }
  if (request.method !== "POST") return reply({ error: "method_not_allowed" }, 405, origin, env);
  if (env.API_RATE_LIMITER) {
    const key = request.headers.get("CF-Connecting-IP") || "unknown";
    const rate = await env.API_RATE_LIMITER.limit({ key });
    if (!rate.success) return reply({ error: "rate_limited" }, 429, origin, env);
  }
  const body = await readJson(request);
  if (pathname === "/api/analyze") return reply(await analyze(body, env), 200, origin, env);
  if (pathname === "/api/scenario") return reply(await scenario(body, env), 200, origin, env);
  if (pathname === "/api/reply") return reply(await characterReply(body, env), 200, origin, env);
  return reply(await evaluate(body, env), 200, origin, env);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    const origins = allowedOrigins(env);
    if (origin && !origins.includes(origin)) return reply({ error: "origin_not_allowed" }, 403, origin, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: makeHeaders(origin, env) });
    try {
      return await handleApi(request, env, origin);
    } catch (error) {
      const status = Number(error?.status) || 500;
      const code = status >= 500 ? (error?.code || "request_failed") : (error?.code || "invalid_request");
      if (status >= 500) console.error("Worker request failed:", code);
      return reply({ error: code }, status, origin, env);
    }
  }
};
