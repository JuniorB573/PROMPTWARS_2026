import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HttpError,
  redactInput,
  safeDisplay,
  cleanTurns,
  cleanClarifications,
  repeatsSummary,
  parseObject,
  buildAnalyzeRequest,
  formatAnalyzeResponse,
  formatScenarioResponse,
  formatEvaluateResponse
} from '../lib/guardrails.mjs';

test('redactInput masks PAN, UPI/emails, links, and 9+ digit numbers while preserving amounts and helplines', () => {
  const input = 'PAN ABCDE1234F, UPI user+1@okicici, link https://evil.example/kyc, phone +91 98765 43210, amount 50000, helpline 1930, date 2026-12-02';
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
  assert.equal(out, 'Call [number omitted] or mail [UPI ID or email omitted] and visit [link omitted]');
});

test('cleanTurns enforces alternating roles and 1..16 turn bounds', () => {
  assert.throws(() => cleanTurns([]), err => err instanceof HttpError && err.status === 400);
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
  const summary = 'This message uses urgent account suspension threats to pressure you into clicking a link.';
  assert.equal(repeatsSummary({ signal: 'Urgency', explanation: summary }, summary), true);
  assert.equal(
    repeatsSummary({ signal: 'Unknown link', explanation: 'It asks you to open an unverified URL.' }, summary),
    false
  );
});

test('parseObject strips fenced json and rejects non-objects', () => {
  assert.deepEqual(parseObject('```json\n{"risk":"high"}\n```'), { risk: 'high' });
  assert.throws(() => parseObject('["array"]'), err => err instanceof HttpError && err.status === 502);
  assert.throws(() => parseObject('not json'), err => err instanceof HttpError && err.code === 'invalid_ai_json');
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
      signals: [{ signal: 'Urgency', excerpt: 'KYC pending', explanation: 'Pressures quick action.' }],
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
