import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';
import {
  HttpError,
  redactInput,
  safeDisplay,
  cleanTurns,
  cleanClarifications,
  repeatsSummary,
  parseObject,
  validateAttachments,
  buildAnalyzeRequest,
  formatAnalyzeResponse,
  buildScenarioRequest,
  formatScenarioResponse,
  buildReplyRequest,
  buildEvaluateRequest,
  formatEvaluateResponse,
  DEFAULT_MODEL,
  buildChatBody,
  extractChatText,
  geminiMediaUrl,
  buildMediaBody,
  extractMediaText
} from '../worker.js';

test('redactInput masks PAN, UPI/emails, links, and 9+ digit numbers while preserving amounts and helplines', () => {
  const input =
    'PAN ABCDE1234F, UPI user+1@okicici, link https://evil.example/kyc, phone +91 98765 43210, amount 50000, helpline 1930, date 2026-12-02';
  const redacted = redactInput(input);
  assert.match(redacted, /\[PAN removed\]/);
  assert.match(redacted, /\[UPI ID or email removed\]/);
  assert.match(redacted, /\[link removed\]/);
  assert.match(redacted, /\[number removed\]/);
  assert.match(redacted, /amount 50000/);
  assert.match(redacted, /helpline 1930/);
  assert.match(redacted, /date 2026-12-02/);
});

test('safeDisplay omits sensitive tokens and caps length', () => {
  const out = safeDisplay('Call 9876543210 or mail foo@bar.com and visit www.scam.test', 120);
  assert.equal(
    out,
    'Call [number omitted] or mail [UPI ID or email omitted] and visit [link omitted]'
  );
});

test('cleanTurns enforces alternating roles and 1..16 turn bounds', () => {
  assert.throws(
    () => cleanTurns([]),
    err => err instanceof HttpError && err.status === 400
  );
  assert.throws(
    () => cleanTurns([{ role: 'scammer', text: 'hello' }]),
    err => err instanceof HttpError && err.code === 'invalid_transcript'
  );
  const cleaned = cleanTurns([
    { role: 'player', text: 'Call me at 9876543210' },
    { role: 'scammer', text: 'Send OTP now' }
  ]);
  assert.deepEqual(cleaned, [
    { role: 'player', text: 'Call me at [number removed]' },
    { role: 'scammer', text: 'Send OTP now' }
  ]);
});

test('cleanClarifications validates count and strips blanks', () => {
  assert.deepEqual(cleanClarifications(null), []);
  assert.deepEqual(cleanClarifications(['  ', 'Sent via SMS']), ['Sent via SMS']);
  assert.throws(
    () => cleanClarifications(['a', 'b', 'c', 'd']),
    err => err instanceof HttpError && err.code === 'invalid_clarifications'
  );
});

test('repeatsSummary catches duplicate or near-duplicate signals', () => {
  const summary =
    'This message uses urgent account suspension threats to pressure you into clicking a link.';
  assert.equal(repeatsSummary({ signal: 'Urgency', explanation: summary }, summary), true);
  assert.equal(
    repeatsSummary(
      { signal: 'Unknown link', explanation: 'It asks you to open an unverified URL.' },
      summary
    ),
    false
  );
});

test('parseObject strips fenced json and rejects non-objects', () => {
  assert.deepEqual(parseObject('```json\n{"risk":"high"}\n```'), { risk: 'high' });
  assert.throws(
    () => parseObject('["array"]'),
    err => err instanceof HttpError && err.status === 502
  );
  assert.throws(
    () => parseObject('not json'),
    err => err instanceof HttpError && err.code === 'invalid_ai_json'
  );
});

test('buildAnalyzeRequest and formatAnalyzeResponse handle clarifications and risk fallback', () => {
  const req = buildAnalyzeRequest({
    language: 'hi',
    message: 'Aapka KYC pending hai',
    clarifications: ['Unknown number se SMS aaya']
  });
  assert.equal(req.language, 'hi');
  assert.equal(req.clarifications.length, 1);

  const res = formatAnalyzeResponse(
    {
      risk: 'invalid_value',
      summary: 'Suspicious KYC urgency.',
      signals: [
        { signal: 'Urgency', excerpt: 'KYC pending', explanation: 'Pressures quick action.' }
      ],
      safeReply: 'Check your bank app directly.',
      needsClarification: true
    },
    'hi',
    req.clarifications
  );
  assert.equal(res.risk, 'uncertain');
  assert.equal(res.needsClarification, true);
  assert.equal(res.signals.length, 1);
});

test('validateAttachments accepts one voice note and one supported photo', () => {
  const attachments = validateAttachments([
    { kind: 'audio', mimeType: 'audio/webm', data: 'YWJj' },
    { kind: 'image', mimeType: 'image/jpeg', data: 'ZGVm' }
  ]);
  assert.deepEqual(
    attachments.map(({ kind, mimeType }) => ({ kind, mimeType })),
    [
      { kind: 'audio', mimeType: 'audio/webm' },
      { kind: 'image', mimeType: 'image/jpeg' }
    ]
  );
});

test('validateAttachments rejects unsupported, duplicate, malformed, and oversized media', () => {
  assert.throws(
    () => validateAttachments([{ kind: 'image', mimeType: 'image/gif', data: 'YWJj' }]),
    err => err instanceof HttpError && err.code === 'unsupported_attachment'
  );
  assert.throws(
    () =>
      validateAttachments([
        { kind: 'audio', mimeType: 'audio/webm', data: 'YWJj' },
        { kind: 'audio', mimeType: 'audio/mpeg', data: 'ZGVm' }
      ]),
    err => err instanceof HttpError && err.code === 'unsupported_attachment'
  );
  assert.throws(
    () => validateAttachments([{ kind: 'audio', mimeType: 'audio/webm', data: 'not base64!' }]),
    err => err instanceof HttpError && err.code === 'attachment_too_large'
  );
  const oversizedBase64 = 'A'.repeat(6_666_668);
  assert.throws(
    () => validateAttachments([{ kind: 'audio', mimeType: 'audio/webm', data: oversizedBase64 }]),
    err => err instanceof HttpError && err.code === 'attachment_too_large'
  );
});

test('buildAnalyzeRequest supports media-only analysis and asks for transcription or image text', () => {
  const audio = buildAnalyzeRequest({
    language: 'fr',
    message: '',
    attachments: [{ kind: 'audio', mimeType: 'audio/webm', data: 'YWJj' }]
  });
  assert.equal(audio.attachments.length, 1);
  assert.match(audio.messages[0].content, /transcribe the suspicious speech/i);
  assert.match(audio.messages[0].content, /"transcription"/);

  const image = buildAnalyzeRequest({
    language: 'en',
    message: '',
    attachments: [{ kind: 'image', mimeType: 'image/png', data: 'YWJj' }]
  });
  assert.equal(image.attachments[0].kind, 'image');
  assert.match(image.messages[0].content, /Read visible message text in the attached image/);
});

test('formatAnalyzeResponse returns a safely redacted voice transcription', () => {
  const response = formatAnalyzeResponse(
    {
      summary: 'Unknown caller asks for payment.',
      signals: [],
      safeReply: 'Verify independently.',
      transcription: 'Appelez le 9876543210 ou écrivez à aide@example.com.'
    },
    'fr',
    []
  );
  assert.equal(
    response.transcription,
    'Appelez le [number omitted] ou écrivez à [UPI ID or email omitted]'
  );
});

test('formatScenarioResponse and formatEvaluateResponse clamp and sanitize outputs', () => {
  const scenario = formatScenarioResponse(
    { title: 'KYC check', opening: 'Update at www.fake.in', warningSignals: ['Urgency'] },
    'en'
  );
  assert.equal(scenario.scenario.opening, 'Update at [link omitted]');

  const evalRes = formatEvaluateResponse({
    score: 145,
    summary: 'Good pause.',
    moments: [{ quote: 'I will check my bank app', safe: true, reason: 'Verified independently.' }],
    signals: ['Artificial urgency'],
    tips: ['Never share OTP']
  });
  assert.equal(evalRes.score, 100);
  assert.equal(evalRes.moments[0].safe, true);
});

test('scenario requests default invalid options and keep source text untrusted', () => {
  const request = buildScenarioRequest({
    language: 'hi',
    topic: 'unknown-topic',
    difficulty: 'impossible',
    sourceMessage: 'Verify at https://fraud.example and call 9876543210'
  });
  assert.match(request.messages[0].content, /scenario generator/i);
  assert.match(request.messages[1].content, /mixed/);
  assert.match(request.messages[1].content, /मध्यम/);
  assert.match(request.messages[1].content, /\[link removed\]/);
  assert.match(request.messages[1].content, /\[number removed\]/);
  assert.doesNotMatch(request.messages[1].content, /https:\/\/fraud\.example/);

  const fresh = buildScenarioRequest({ language: 'xx' });
  assert.match(fresh.messages[1].content, /Create a fresh fictional scenario/);
});

test('scenario formatting requires an opening and caps returned warning signals', () => {
  assert.throws(
    () => formatScenarioResponse({ title: 'Incomplete scenario' }, 'en'),
    err => err instanceof HttpError && err.code === 'invalid_ai_json'
  );
  const formatted = formatScenarioResponse(
    {
      opening: 'Hello. Visit https://bad.example',
      warningSignals: ['one', 'two', 'three', 'four', 'five']
    },
    'en'
  );
  assert.equal(formatted.scenario.opening, 'Hello. Visit [link omitted]');
  assert.equal(formatted.scenario.warningSignals.length, 4);
});

test('reply and coach requests validate the scene and preserve safe conversation context', () => {
  const body = {
    language: 'fr',
    scenario: {
      title: 'Fiction',
      context: 'Practice',
      opening: 'Bonjour',
      hiddenGoal: 'Create urgency'
    },
    turns: [
      { role: 'player', text: 'Je vais vérifier par le site officiel.' },
      { role: 'scammer', text: 'Faites-le vite.' }
    ]
  };
  const reply = buildReplyRequest(body);
  assert.match(reply.messages[0].content, /Speak naturally, warmly and politely in French/);
  assert.deepEqual(reply.messages.slice(1), [
    { role: 'user', content: 'Je vais vérifier par le site officiel.' },
    { role: 'assistant', content: 'Faites-le vite.' }
  ]);
  const coach = buildEvaluateRequest(body);
  assert.match(coach.messages[1].content, /Greetings and small talk are not risky choices/);
  assert.throws(
    () => buildReplyRequest({ turns: [], scenario: null }),
    err => err.code === 'invalid_transcript'
  );
  assert.throws(
    () => buildReplyRequest({ turns: [{ role: 'player', text: 'Hi' }], scenario: null }),
    err => err.code === 'invalid_scenario'
  );
  assert.throws(
    () => buildEvaluateRequest({ turns: [{ role: 'player', text: 'hello' }], scenario: {} }),
    err => err.code === 'invalid_scenario'
  );
});

test('Worker status, CORS, routes, JSON content type, and rate limits are enforced', async () => {
  const env = { ALLOWED_ORIGINS: 'https://scamsathi.example' };
  const status = await worker.fetch(
    new Request('https://worker.example/api/status', {
      headers: { origin: 'https://scamsathi.example' }
    }),
    env
  );
  assert.equal(status.status, 200);
  assert.equal(status.headers.get('access-control-allow-origin'), 'https://scamsathi.example');
  assert.equal(status.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await status.json(), { configured: false, model: 'gemini-3.5-flash-lite' });

  const preflight = await worker.fetch(
    new Request('https://worker.example/api/analyze', {
      method: 'OPTIONS',
      headers: { origin: 'https://scamsathi.example' }
    }),
    env
  );
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS');

  const blockedOrigin = await worker.fetch(
    new Request('https://worker.example/api/status', {
      headers: { origin: 'https://other.example' }
    }),
    env
  );
  assert.equal(blockedOrigin.status, 403);
  assert.deepEqual(await blockedOrigin.json(), { error: 'origin_not_allowed' });

  const unknown = await worker.fetch(new Request('https://worker.example/api/nope'), env);
  assert.equal(unknown.status, 404);
  const wrongMethod = await worker.fetch(new Request('https://worker.example/api/analyze'), env);
  assert.equal(wrongMethod.status, 405);

  const wrongType = await worker.fetch(
    new Request('https://worker.example/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: '{}'
    }),
    env
  );
  assert.equal(wrongType.status, 415);

  const notConfigured = await worker.fetch(
    new Request('https://worker.example/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'Suspicious bank message' })
    }),
    env
  );
  assert.equal(notConfigured.status, 503);
  assert.deepEqual(await notConfigured.json(), { error: 'ai_not_configured' });

  const limited = await worker.fetch(
    new Request('https://worker.example/api/analyze', { method: 'POST' }),
    {
      ...env,
      API_RATE_LIMITER: { limit: async () => ({ success: false }) }
    }
  );
  assert.equal(limited.status, 429);
});

test('all four Worker operations return safely formatted AI results', async () => {
  const originalFetch = globalThis.fetch;
  const origin = 'https://scamsathi.example';
  const env = { ALLOWED_ORIGINS: origin, GEMINI_API_KEY: 'test-only-key' };
  const providerCalls = [];
  const aiOutputs = [
    JSON.stringify({
      risk: 'high',
      summary: 'The message creates urgency.',
      signals: [],
      safeReply: 'I will verify independently.',
      needsClarification: false
    }),
    JSON.stringify({
      title: 'Fictional delivery',
      context: 'A practice message.',
      opening: 'A parcel needs attention.',
      hiddenGoal: 'Create urgency',
      warningSignals: ['Urgency']
    }),
    'Please check through an official channel. Call 9876543210.',
    JSON.stringify({
      score: 82,
      summary: 'You paused before acting.',
      moments: [{ quote: 'I will verify', safe: true, reason: 'Independent check.' }],
      signals: [],
      tips: ['Use an official app.']
    })
  ];
  globalThis.fetch = async (url, options) => {
    providerCalls.push({ url: String(url), options });
    const content = aiOutputs.shift();
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  };
  const post = (path, body) =>
    worker.fetch(
      new Request(`https://worker.example${path}`, {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify(body)
      }),
      env
    );

  try {
    const analysis = await post('/api/analyze', {
      language: 'en',
      message: 'Your account needs attention today.'
    });
    assert.equal(analysis.status, 200);
    assert.equal((await analysis.json()).risk, 'high');

    const scenario = await post('/api/scenario', {
      language: 'en',
      topic: 'mixed',
      difficulty: 'beginner'
    });
    assert.equal(scenario.status, 200);
    assert.equal((await scenario.json()).scenario.title, 'Fictional delivery');

    const conversation = {
      language: 'en',
      scenario: { title: 'Practice', opening: 'A suspicious caller asks for a fee.' },
      turns: [{ role: 'player', text: 'I will verify through the official site.' }]
    };
    const reply = await post('/api/reply', conversation);
    assert.equal(
      (await reply.json()).message,
      'Please check through an official channel. Call [number omitted].'
    );

    const evaluation = await post('/api/evaluate', conversation);
    assert.equal((await evaluation.json()).score, 82);
    assert.equal(providerCalls.length, 4);
    assert.ok(
      providerCalls.every(call => call.options.headers.authorization === 'Bearer test-only-key')
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('multimodal Worker analysis forwards an attachment and formats its transcription', async () => {
  const originalFetch = globalThis.fetch;
  let providerRequest;
  globalThis.fetch = async (url, options) => {
    providerRequest = {
      url: String(url),
      body: JSON.parse(options.body),
      key: options.headers['x-goog-api-key']
    };
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    risk: 'medium',
                    summary: 'The speaker asks for an urgent payment.',
                    signals: [],
                    safeReply: 'I will check independently.',
                    transcription: 'Send 9876543210 rupees now.'
                  })
                }
              ]
            }
          }
        ]
      }),
      { status: 200 }
    );
  };
  try {
    const response = await worker.fetch(
      new Request('https://worker.example/api/analyze', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          language: 'en',
          message: '',
          attachments: [{ kind: 'audio', mimeType: 'audio/webm', data: 'YWJj' }]
        })
      }),
      { GEMINI_API_KEY: 'test-only-key' }
    );
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.transcription, 'Send [number omitted] rupees now.');
    assert.match(providerRequest.url, /generativelanguage\.googleapis\.com/);
    assert.equal(providerRequest.key, 'test-only-key');
    assert.deepEqual(providerRequest.body.contents[0].parts[1], {
      inlineData: { mimeType: 'audio/webm', data: 'YWJj' }
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('Worker converts invalid JSON and provider failures to bounded errors', async () => {
  const invalidJson = await worker.fetch(
    new Request('https://worker.example/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{broken'
    }),
    {}
  );
  assert.equal(invalidJson.status, 400);
  assert.deepEqual(await invalidJson.json(), { error: 'invalid_json' });

  const originalFetch = globalThis.fetch;
  const originalConsoleError = console.error;
  const payload = { language: 'en', topic: 'mixed', difficulty: 'beginner' };
  const request = () =>
    worker.fetch(
      new Request('https://worker.example/api/scenario', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      }),
      { GEMINI_API_KEY: 'test-only-key' }
    );
  console.error = () => {};
  try {
    globalThis.fetch = async () => {
      throw new Error('network unavailable');
    };
    const networkError = await request();
    assert.equal(networkError.status, 502);
    assert.deepEqual(await networkError.json(), { error: 'ai_unavailable' });

    globalThis.fetch = async () => new Response('provider failure', { status: 503 });
    const providerError = await request();
    assert.equal(providerError.status, 502);
    assert.deepEqual(await providerError.json(), { error: 'ai_provider_error' });

    globalThis.fetch = async () => new Response('not json', { status: 200 });
    const emptyError = await request();
    assert.equal(emptyError.status, 502);
    assert.deepEqual(await emptyError.json(), { error: 'empty_ai_response' });
  } finally {
    globalThis.fetch = originalFetch;
    console.error = originalConsoleError;
  }
});

test('shared provider helpers build bounded requests and reject empty responses', () => {
  const messages = [
    { role: 'system', content: 'Rules' },
    { role: 'user', content: 'Data' }
  ];
  assert.deepEqual(buildChatBody(DEFAULT_MODEL, messages, true), {
    model: DEFAULT_MODEL,
    messages,
    temperature: 0.2,
    max_tokens: 900,
    response_format: { type: 'json_object' }
  });
  assert.equal('response_format' in buildChatBody(DEFAULT_MODEL, messages, false), false);
  assert.equal(extractChatText({ choices: [{ message: { content: '  hi  ' } }] }), 'hi');
  assert.throws(
    () => extractChatText({ choices: [] }),
    err => err instanceof HttpError && err.code === 'empty_ai_response'
  );

  assert.match(geminiMediaUrl('model name'), /\/models\/model%20name:generateContent$/);
  const media = buildMediaBody(messages, [{ kind: 'image', mimeType: 'image/png', data: 'YWJj' }]);
  assert.equal(media.contents[0].parts[0].text, 'SYSTEM: Rules\n\nUSER: Data');
  assert.deepEqual(media.contents[0].parts[1], {
    inlineData: { mimeType: 'image/png', data: 'YWJj' }
  });
  assert.equal(media.generationConfig.responseMimeType, 'application/json');
  assert.equal(
    extractMediaText({
      candidates: [{ content: { parts: [{ text: '{"a"' }, { text: ':1} ' }] } }]
    }),
    '{"a":1}'
  );
  assert.throws(
    () => extractMediaText({ candidates: [] }),
    err => err instanceof HttpError && err.code === 'empty_ai_response'
  );
});
