'use strict';
// ScamSathi front end: language switching, scam detector, simulation game, voice, sharing and quiz.
// Localized strings (`copy`), sample messages and quiz questions come from i18n.js.

const API_BASE = (window.PROMPTWARS_API_BASE || '').replace(/\/+$/, '');

/** Limits mirrored from the Worker so the user gets an immediate, translated message. */
const MAX_PLAYER_TURNS = 8;
const MAX_CLARIFICATIONS = 2;
const MAX_MESSAGE_CHARS = 3000;
const MAX_MEDIA_BYTES = 5_000_000;
const QUIZ_LENGTH = 5;
/** Minimum length before a summary/signal containing the other counts as a repeat. */
const REPEAT_MIN_CHARS = 28;
/** Bytes converted per `String.fromCharCode` call when encoding a file to base64. */
const BASE64_CHUNK_BYTES = 0x8000;

// Shared UI state.
let lang = 'en';
let busy = false;
let scanBusy = false;
// Simulation state: `{ turns, scenario }` while a round is active.
let session = null;
// Detector state for the message currently being analyzed and its follow-ups.
let analyzedMessage = '';
let analyzedAttachments = [];
let scanAttachments = [];
let analysisClarifications = [];
let analyzedResult = null;
let analyzedLanguage = 'en';
// Voice dictation and read-aloud state.
let recognition = null;
let dictationBase = '';
let dictationFinal = '';
let activeVoiceControls = null;
let speechSequence = 0;

const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;

/** Shorthand for `document.getElementById`. */
const $ = id => document.getElementById(id);
/** Translates a key in the current language, falling back to English, then to the key. */
const tr = k => copy[lang][k] || copy.en[k] || k;

/** Applies a language to every translated element and accessible label. */
function setLang(next) {
  lang = ['en', 'fr', 'hi'].includes(next) ? next : 'en';
  document.documentElement.lang = lang === 'hi' ? 'hi-IN' : lang;
  document.querySelectorAll('[data-i18n]').forEach(n => {
    const v = tr(n.dataset.i18n);
    if (v.includes('<')) n.innerHTML = v;
    else n.textContent = v;
  });
  document
    .querySelectorAll('[data-i18n-placeholder]')
    .forEach(n => (n.placeholder = tr(n.dataset.i18nPlaceholder)));
  document.querySelectorAll('[data-lang]').forEach(b => {
    const selected = b.dataset.lang === lang;
    b.classList.toggle('active', selected);
    b.setAttribute('aria-pressed', String(selected));
  });
  const a11yLabels =
    lang === 'fr'
      ? ['Choisir la langue', 'Mode d’entraînement']
      : lang === 'hi'
        ? ['भाषा चुनें', 'अभ्यास मोड']
        : ['Choose language', 'Practice mode'];
  document.querySelector('.lang')?.setAttribute('aria-label', a11yLabels[0]);
  document.querySelector('.mode-switch')?.setAttribute('aria-label', a11yLabels[1]);
  $('gameState').textContent = busy
    ? tr('working')
    : session
      ? $('report').classList.contains('hidden')
        ? tr('playing')
        : tr('done')
      : tr('ready');
  if (analyzedResult && !$('scanResult').classList.contains('hidden')) {
    if (lang !== analyzedLanguage) requestAnalysis(analysisClarifications);
    else renderScan(analyzedResult);
  }
}
/** Shows a status line under the simulation chat. */
function showStatus(text, error = false) {
  $('status').textContent = text || '';
  $('status').classList.toggle('error', error);
}
/** Appends a chat bubble (`player` or `scammer`) to the simulation log. */
function addBubble(kind, text) {
  const b = document.createElement('div');
  b.className = 'bubble ' + kind;
  const head = document.createElement('div');
  head.className = 'bubble-head';
  const label = document.createElement('div');
  label.className = 'bubble-label';
  label.textContent = kind === 'player' ? 'YOU' : $('scenarioTitle').textContent || 'AI SIMULATOR';
  head.append(label);
  if (kind === 'scammer') head.append(voiceButton(text, tr('listen'), 'bubble-speak'));
  b.append(head, document.createTextNode(text));
  $('chatLog').append(b);
  $('chatLog').scrollTop = $('chatLog').scrollHeight;
}
/** Restores a read-aloud control to its idle state. */
function resetVoiceControls(controls) {
  if (!controls) return;
  controls.querySelector('.voice-listen').hidden = false;
  controls.querySelector('.voice-stop').hidden = true;
}
/** Stops any read-aloud in progress and resets every control. */
function cancelSpeech() {
  speechSequence++;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (activeVoiceControls) resetVoiceControls(activeVoiceControls);
  activeVoiceControls = null;
  document.querySelectorAll('.voice-controls').forEach(resetVoiceControls);
}
/** Speech locale matching the interface language. */
function voiceLocale() {
  return lang === 'fr' ? 'fr-FR' : lang === 'hi' ? 'hi-IN' : 'en-IN';
}
/** Reads text aloud with the browser's speech synthesis. */
function speakMessage(text, controls) {
  if (!('speechSynthesis' in window)) {
    showStatus(tr('voiceUnsupported'), true);
    return;
  }
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    window.speechSynthesis.cancel();
    if (activeVoiceControls) resetVoiceControls(activeVoiceControls);
    activeVoiceControls = null;
    speechSequence++;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voiceLocale();
  const currentSequence = ++speechSequence;
  activeVoiceControls = controls;
  controls.querySelector('.voice-listen').hidden = true;
  controls.querySelector('.voice-stop').hidden = false;
  utterance.onend = utterance.onerror = () => {
    if (currentSequence !== speechSequence) return;
    resetVoiceControls(controls);
    activeVoiceControls = null;
  };
  window.speechSynthesis.speak(utterance);
}
/** Stops the read-aloud started from the given control. */
function stopSpeech(controls) {
  if (activeVoiceControls === controls) {
    speechSequence++;
    window.speechSynthesis.cancel();
    activeVoiceControls = null;
  }
  resetVoiceControls(controls);
}
/** Creates a Listen/Stop pair of buttons that reads `text` aloud. */
function voiceButton(text, label = tr('listen'), extraClass = '') {
  const controls = document.createElement('span');
  controls.className = `voice-controls ${extraClass}`.trim();
  const listen = document.createElement('button');
  listen.type = 'button';
  listen.className = 'voice-btn voice-listen';
  listen.textContent = label;
  listen.setAttribute('aria-label', label);
  listen.addEventListener('click', () => speakMessage(text, controls));
  const stop = document.createElement('button');
  stop.type = 'button';
  stop.className = 'voice-btn voice-stop';
  stop.textContent = tr('stopListen');
  stop.setAttribute('aria-label', tr('stopListen'));
  stop.hidden = true;
  stop.addEventListener('click', () => stopSpeech(controls));
  controls.append(listen, stop);
  return controls;
}
/** Toggles speech-to-text dictation into the given input. */
function startDictation(targetId = 'reply', buttonId = 'dictate', statusId = 'voiceStatus') {
  if (recognition) {
    recognition.stop();
    return;
  }
  if (!SpeechRecognitionApi) {
    $(statusId).textContent = tr('voiceUnsupported');
    return;
  }
  recognition = new SpeechRecognitionApi();
  recognition.lang = voiceLocale();
  recognition.interimResults = true;
  recognition.continuous = true;
  dictationBase = $(targetId).value.trim();
  dictationFinal = '';
  $(buttonId).textContent = tr('stopDictation');
  $(statusId).textContent = tr('listening');
  recognition.onresult = e => {
    let finalText = '',
      interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
      else interim += e.results[i][0].transcript;
    }
    dictationFinal += finalText;
    const addition = (dictationFinal + interim).trim();
    $(targetId).value = [dictationBase, addition]
      .filter(Boolean)
      .join(dictationBase && addition ? ' ' : '');
  };
  recognition.onerror = () => {
    $(statusId).textContent = tr('voiceError');
  };
  recognition.onend = () => {
    recognition = null;
    $(buttonId).textContent = tr('dictate');
    $(statusId).textContent = '';
    $(targetId).focus();
  };
  recognition.start();
}
/** Disables the simulation controls while a request is running. */
function setBusy(v) {
  busy = v;
  $('start').disabled = v;
  $('send').disabled = v;
  $('end').disabled = v;
  $('reply').disabled = v;
  $('gameState').textContent = v ? tr('working') : session ? tr('playing') : tr('ready');
}
/** POSTs JSON to the Worker and returns the parsed response, throwing on HTTP errors. */
async function api(path, data) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(data)
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'request_failed');
  return body;
}
/** Starts a new simulation round by asking the AI for a scenario. */
async function begin() {
  if (busy) return;
  session = { turns: [], scenario: null };
  $('report').classList.add('hidden');
  $('report').replaceChildren();
  $('empty').classList.add('hidden');
  $('activeGame').classList.remove('hidden');
  $('chatLog').replaceChildren();
  $('scenarioTitle').textContent = '';
  $('scenarioSummary').textContent = '';
  showStatus(tr('starting'));
  setBusy(true);
  try {
    const x = await api('/api/scenario', {
      language: lang,
      topic: $('topic').value,
      difficulty: $('difficulty').value,
      sourceMessage: analyzedMessage
    });
    session.scenario = x.scenario;
    $('scenarioTitle').textContent = x.scenario.title;
    $('scenarioSummary').textContent = x.scenario.context;
    addBubble('scammer', x.scenario.opening);
    showStatus('');
    $('reply').focus();
  } catch (e) {
    session = null;
    $('activeGame').classList.add('hidden');
    $('empty').classList.remove('hidden');
    showStatus(e.message === 'ai_not_configured' ? tr('apiOffline') : tr('scenarioError'), true);
  } finally {
    setBusy(false);
  }
}
/**
 * Masks PAN, UPI IDs/emails, links and long numbers before text leaves the browser.
 * Mirrors `redactInput` in worker.js, which applies the same rules again server-side.
 */
function safeInput(s) {
  return String(s)
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[PAN removed]')
    .replace(/[\w.+-]{2,}@[\w.-]{2,}/gi, '[UPI ID or email removed]')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '[link removed]')
    .replace(/(?<!\d)(?:\+?\d[\s.-]?){8,}\d(?!\d)/g, '[number removed]');
}
/** Sends the learner's reply and shows the simulated character's answer. */
async function sendReply(e) {
  e.preventDefault();
  if (!session || busy) return;
  const value = safeInput($('reply').value.trim());
  if (!value) return;
  if (session.turns.filter(x => x.role === 'player').length >= MAX_PLAYER_TURNS) {
    showStatus(tr('maxTurns'));
    return;
  }
  const input = $('reply');
  input.value = '';
  session.turns.push({ role: 'player', text: value });
  addBubble('player', value);
  showStatus(tr('thinking'));
  setBusy(true);
  try {
    const x = await api('/api/reply', {
      scenario: session.scenario,
      turns: session.turns,
      language: lang
    });
    session.turns.push({ role: 'scammer', text: x.message });
    addBubble('scammer', x.message);
    showStatus('');
  } catch (err) {
    session.turns.pop();
    $('chatLog').lastElementChild?.remove();
    showStatus(tr('replyError'), true);
    input.value = value;
  } finally {
    setBusy(false);
    input.focus();
  }
}
/** Builds a report card listing strings or coach moments. */
function listCard(title, items) {
  const card = document.createElement('div');
  card.className = 'report-card';
  const h = document.createElement('h4');
  h.textContent = title;
  card.append(h);
  const ul = document.createElement('ul');
  (items || []).forEach(item => {
    const li = document.createElement('li');
    if (typeof item === 'string') li.textContent = item;
    else {
      li.className = item.safe ? 'safe' : 'unsafe';
      li.textContent =
        (item.safe ? '✓ ' : '⚠ ') + (item.quote ? `“${item.quote}” — ` : '') + item.reason;
    }
    ul.append(li);
  });
  card.append(ul);
  return card;
}
/** Ends the round and asks the AI coach for feedback. */
async function finish() {
  if (!session || busy) return;
  if (!session.turns.some(x => x.role === 'player')) {
    showStatus(tr('noReplies'), true);
    return;
  }
  setBusy(true);
  showStatus(tr('judging'));
  try {
    const x = await api('/api/evaluate', {
      scenario: session.scenario,
      turns: session.turns,
      language: lang
    });
    renderReport(x);
    $('gameState').textContent = tr('done');
    showStatus('');
  } catch (e) {
    showStatus(tr('reportError'), true);
  } finally {
    setBusy(false);
  }
}
/** Builds the official help and reporting links panel. */
function resourcePanel() {
  const panel = document.createElement('div');
  panel.className = 'resource-box';
  const h = document.createElement('h4');
  h.textContent = tr('reportTitle');
  const p = document.createElement('p');
  p.textContent = tr('reportCopy');
  const links = document.createElement('div');
  links.className = 'resource-links';
  for (const [label, url] of [
    [tr('cyberPortal'), 'https://www.cybercrime.gov.in/'],
    [tr('sancharPortal'), 'https://www.sancharsaathi.gov.in/']
  ]) {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = label;
    links.append(a);
  }
  panel.append(h, p, links);
  return panel;
}
/** Renders the coach's score, summary, moments, signals and tips. */
function renderReport(r) {
  const box = $('report');
  box.replaceChildren();
  box.classList.remove('hidden');
  const top = document.createElement('div');
  top.className = 'score-row';
  const score = document.createElement('div');
  score.className = 'score';
  score.textContent = `${r.score}/100`;
  const copyBox = document.createElement('div');
  copyBox.className = 'score-copy';
  const strong = document.createElement('strong');
  strong.textContent = tr('scoreLabel');
  const small = document.createElement('span');
  small.textContent = r.summary;
  copyBox.append(strong, small);
  top.append(score, copyBox);
  box.append(
    top,
    voiceButton(
      [
        r.summary,
        ...(r.moments || []).map(m => `${m.quote || ''} ${m.reason || ''}`),
        ...(r.signals || []),
        ...(r.tips || [])
      ]
        .filter(Boolean)
        .join('. '),
      tr('listenCoach')
    )
  );
  const grid = document.createElement('div');
  grid.className = 'report-grid';
  grid.append(
    listCard(tr('transcript'), r.moments || []),
    listCard(tr('signals'), r.signals || []),
    listCard(tr('tips'), r.tips || [])
  );
  box.append(grid, resourcePanel());
  const again = document.createElement('button');
  again.className = 'secondary report-again-button';
  again.type = 'button';
  again.textContent = tr('again');
  again.onclick = begin;
  box.append(again);
}
/** Renders a detector result, its follow-up field and practice button. */
function renderScan(result, updated = false) {
  const box = $('scanResult');
  box.replaceChildren();
  box.classList.remove('hidden');
  const normalized = value =>
    String(value || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const summaryKey = normalized(result.summary);
  const signals = (result.signals || []).filter(signal => {
    const parts = [normalized(signal.signal), normalized(signal.explanation)].filter(Boolean);
    return !parts.some(
      part =>
        part === summaryKey ||
        (summaryKey.length > REPEAT_MIN_CHARS && part.includes(summaryKey)) ||
        (part.length > REPEAT_MIN_CHARS && summaryKey.includes(part))
    );
  });
  if (updated) {
    const note = document.createElement('div');
    note.className = 'update-note';
    note.textContent = tr('analysisUpdated');
    box.append(note);
  }
  box.append(
    voiceButton(
      [
        result.summary,
        ...signals.map(x => `${x.signal}. ${x.explanation}`),
        result.safeReply,
        result.method
      ]
        .filter(Boolean)
        .join('. '),
      tr('listenAnalysis')
    )
  );
  if (result.transcription) {
    const transcriptTitle = document.createElement('h4');
    transcriptTitle.textContent = tr('transcription');
    const transcript = document.createElement('p');
    transcript.textContent = result.transcription;
    const note = document.createElement('p');
    note.className = 'hint';
    note.textContent = tr('transcriptionTip');
    box.append(transcriptTitle, transcript, note);
  }
  const badge = document.createElement('div');
  badge.className = 'risk-badge ' + result.risk;
  badge.textContent = tr(
    result.risk === 'low'
      ? 'low'
      : result.risk === 'high'
        ? 'high'
        : result.risk === 'uncertain'
          ? 'uncertain'
          : 'medium'
  );
  const heading = document.createElement('h4');
  heading.textContent = tr('risk');
  box.append(badge, heading);
  const summary = document.createElement('p');
  summary.textContent = result.summary;
  box.append(summary);
  const evidenceTitle = document.createElement('h4');
  evidenceTitle.textContent = tr('evidence');
  box.append(evidenceTitle);
  const ul = document.createElement('ul');
  signals.forEach(signal => {
    const li = document.createElement('li');
    const strong = document.createElement('strong');
    strong.textContent = signal.signal + ': ';
    li.append(
      strong,
      document.createTextNode((signal.excerpt ? `“${signal.excerpt}” — ` : '') + signal.explanation)
    );
    ul.append(li);
  });
  if (!ul.children.length) {
    const li = document.createElement('li');
    li.textContent = tr('noSignals');
    ul.append(li);
  }
  box.append(ul);
  const replyTitle = document.createElement('h4');
  replyTitle.textContent = tr('safeReply');
  box.append(replyTitle);
  const reply = document.createElement('p');
  reply.className = 'safe-reply';
  reply.textContent = result.safeReply;
  box.append(reply);
  if (analysisClarifications.length) {
    const history = document.createElement('div');
    history.className = 'clarification-history';
    const hTitle = document.createElement('h4');
    hTitle.textContent = tr('clarificationHistory');
    const hList = document.createElement('ul');
    analysisClarifications.forEach(item => {
      const li = document.createElement('li');
      li.textContent = item;
      hList.append(li);
    });
    history.append(hTitle, hList);
    box.append(history);
  }
  if (analysisClarifications.length < MAX_CLARIFICATIONS) {
    const label = document.createElement('label');
    label.className = 'field-label';
    label.htmlFor = 'analysisClarification';
    label.textContent = tr('clarificationLabel');
    const clarification = document.createElement('textarea');
    clarification.id = 'analysisClarification';
    clarification.className = 'text-input clarification-input';
    clarification.maxLength = 250;
    clarification.placeholder = tr('clarificationPlaceholder');
    const actions = document.createElement('div');
    actions.className = 'detector-actions';
    const sendClarification = document.createElement('button');
    sendClarification.id = 'continueAnalysisBtn';
    sendClarification.type = 'button';
    sendClarification.className = 'secondary';
    sendClarification.textContent = tr('continueAnalysis');
    sendClarification.addEventListener('click', continueAnalysis);
    const clarStatus = document.createElement('span');
    clarStatus.id = 'clarificationStatus';
    clarStatus.className = 'hint';
    clarStatus.setAttribute('role', 'status');
    actions.append(sendClarification, clarStatus);
    box.append(label, clarification, actions);
  } else {
    const limit = document.createElement('p');
    limit.className = 'hint';
    limit.textContent = tr('clarificationLimit');
    box.append(limit);
  }
  const methodTitle = document.createElement('h4');
  methodTitle.textContent = tr('promptMethod');
  box.append(methodTitle);
  const method = document.createElement('p');
  method.textContent = result.method;
  box.append(method);
  if (result.risk === 'medium' || result.risk === 'high') box.append(resourcePanel());
  const practice = document.createElement('button');
  practice.type = 'button';
  practice.className = 'secondary';
  practice.textContent = tr('practice');
  practice.addEventListener('click', () => {
    setMode('simulation');
    begin();
  });
  box.append(practice);
}
/** Shows a detector status message. */
function setScanStatus(targetId, text, isError = false) {
  const el = $(targetId);
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('error', isError);
}
/** Sends the current message, attachments and clarifications for analysis. */
async function requestAnalysis(clarifications = analysisClarifications, fromClarification = false) {
  if ((!analyzedMessage && !analyzedAttachments.length) || scanBusy) return;
  const message = safeInput(analyzedMessage);
  const cleanClarifications = clarifications
    .map(text => safeInput(text))
    .filter(Boolean)
    .slice(0, MAX_CLARIFICATIONS);
  const statusId = fromClarification ? 'clarificationStatus' : 'scanStatus';
  if (message.length > MAX_MESSAGE_CHARS) {
    setScanStatus(statusId, tr('scanError'), true);
    return;
  }
  scanBusy = true;
  $('analyze').disabled = true;
  const clarBtn = $('continueAnalysisBtn'),
    clarInput = $('analysisClarification');
  if (clarBtn) {
    clarBtn.disabled = true;
    if (fromClarification) clarBtn.textContent = tr('analyzing');
  }
  if (clarInput) clarInput.disabled = true;
  setScanStatus(statusId, tr('analyzing'));
  try {
    const result = await api('/api/analyze', {
      language: lang,
      message,
      clarifications: cleanClarifications,
      attachments: analyzedAttachments.map(({ kind, mimeType, data }) => ({ kind, mimeType, data }))
    });
    analysisClarifications = cleanClarifications;
    analyzedResult = result;
    analyzedLanguage = lang;
    renderScan(result, fromClarification);
    setScanStatus('scanStatus', '');
    if (fromClarification) $('scanResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    const errText =
      e.message === 'ai_not_configured'
        ? tr('apiOffline')
        : e.message === 'rate_limited'
          ? tr('rateLimited')
          : tr('scanError');
    setScanStatus(statusId, errText, true);
  } finally {
    scanBusy = false;
    $('analyze').disabled = false;
    if (clarBtn && clarBtn.isConnected) {
      clarBtn.disabled = false;
      clarBtn.textContent = tr('continueAnalysis');
    }
    if (clarInput && clarInput.isConnected) clarInput.disabled = false;
  }
}
/** Starts a fresh analysis of the message typed in the detector. */
async function analyzeMessage() {
  if (scanBusy) return;
  const message = $('scanText').value.trim();
  if (!message && !scanAttachments.length) {
    setScanStatus('scanStatus', tr('emptyScan'), true);
    return;
  }
  analyzedMessage = message;
  analyzedAttachments = scanAttachments.slice();
  analysisClarifications = [];
  analyzedResult = null;
  $('scanResult').classList.add('hidden');
  await requestAnalysis([], false);
}
/** Re-runs the analysis with the learner's latest clarification. */
async function continueAnalysis() {
  const clarification = $('analysisClarification')?.value.trim();
  if ((!analyzedMessage && !analyzedAttachments.length) || scanBusy) return;
  if (!clarification) {
    setScanStatus('clarificationStatus', tr('emptyClarification'), true);
    $('analysisClarification')?.focus();
    return;
  }
  await requestAnalysis([...analysisClarifications, clarification], true);
}
/** Switches between the detector and simulation panels. */
function setMode(mode) {
  const detector = mode === 'detector';
  $('detectorPanel').classList.toggle('hidden', !detector);
  $('simulationPanel').classList.toggle('hidden', detector);
  $('detectorMode').classList.toggle('active', detector);
  $('simMode').classList.toggle('active', !detector);
  $('detectorMode').setAttribute('aria-pressed', String(detector));
  $('simMode').setAttribute('aria-pressed', String(!detector));
}
$('detectorMode').addEventListener('click', () => setMode('detector'));
$('simMode').addEventListener('click', () => setMode('simulation'));
$('analyze').addEventListener('click', analyzeMessage);
document.querySelectorAll('.sample-chip').forEach(btn =>
  btn.addEventListener('click', () => {
    const example = (sampleMessages[lang] || sampleMessages.en)[btn.dataset.sample];
    if (!example) return;
    $('scanText').value = example;
    setScanStatus('scanStatus', '');
    $('scanText').focus();
  })
);
/** Lists attached media and invalidates any previous analysis. */
function updateMediaList() {
  const labels = scanAttachments.map(item =>
    tr(item.kind === 'audio' ? 'audioAttached' : 'imageAttached')
  );
  $('mediaList').textContent = labels.length ? `${tr('mediaReady')}: ${labels.join(' + ')}` : '';
  $('clearMedia').classList.toggle('hidden', !labels.length);
  analyzedAttachments = [];
  analyzedResult = null;
  analysisClarifications = [];
  $('scanResult').classList.add('hidden');
}
/** Normalizes a file's MIME type, guessing from its extension when missing. */
function fileMime(file) {
  let mime = (file.type || '').toLowerCase().split(';')[0];
  if (mime === 'audio/x-wav') mime = 'audio/wav';
  if (mime === 'audio/x-m4a' || mime === 'audio/mp4') mime = 'audio/m4a';
  if (mime === 'image/jpg') mime = 'image/jpeg';
  if (mime) return mime;
  const ext = file.name.split('.').pop().toLowerCase();
  const map = {
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    m4a: 'audio/m4a',
    aac: 'audio/aac',
    ogg: 'audio/ogg',
    oga: 'audio/ogg',
    opus: 'audio/opus',
    flac: 'audio/flac',
    aiff: 'audio/aiff',
    aif: 'audio/aiff',
    webm: 'audio/webm',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
  };
  return map[ext] || '';
}
/** Encodes a file's bytes as base64. */
async function base64File(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK_BYTES) {
    binary += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK_BYTES));
  }
  return btoa(binary);
}
/** Validates and attaches a voice note or photo to the detector. */
async function addMedia(file, kind) {
  if (!file) return;
  if (file.size > MAX_MEDIA_BYTES) {
    $('scanVoiceStatus').textContent = tr('mediaTooLarge');
    return;
  }
  const mimeType = fileMime(file);
  const allowed =
    kind === 'audio'
      ? [
          'audio/wav',
          'audio/mp3',
          'audio/mpeg',
          'audio/aiff',
          'audio/aac',
          'audio/ogg',
          'audio/flac',
          'audio/m4a',
          'audio/opus',
          'audio/webm'
        ]
      : ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(mimeType)) {
    $('scanVoiceStatus').textContent = tr('mediaUnsupported');
    return;
  }
  try {
    const data = await base64File(file);
    const next = scanAttachments.filter(x => x.kind !== kind);
    if (next.reduce((sum, item) => sum + item.size, 0) + file.size > 8_000_000) {
      $('scanVoiceStatus').textContent = tr('mediaCombinedTooLarge');
      return;
    }
    scanAttachments = next.concat({ kind, mimeType, size: file.size, data });
    $('scanVoiceStatus').textContent = '';
    updateMediaList();
  } catch {
    $('scanVoiceStatus').textContent = tr('scanError');
  }
}
$('addAudio').addEventListener('click', () => $('audioFile').click());
$('addImage').addEventListener('click', () => $('imageFile').click());
$('audioFile').addEventListener('change', e => {
  addMedia(e.target.files?.[0], 'audio');
  e.target.value = '';
});
$('imageFile').addEventListener('change', e => {
  addMedia(e.target.files?.[0], 'image');
  e.target.value = '';
});
$('clearMedia').addEventListener('click', () => {
  scanAttachments = [];
  analyzedAttachments = [];
  updateMediaList();
  $('scanVoiceStatus').textContent = '';
});
$('dictate').addEventListener('click', () => startDictation('reply', 'dictate', 'voiceStatus'));
$('dictateScan').addEventListener('click', () =>
  startDictation('scanText', 'dictateScan', 'scanVoiceStatus')
);
$('start').addEventListener('click', begin);
$('replyForm').addEventListener('submit', sendReply);
$('end').addEventListener('click', finish);
$('reset').addEventListener('click', () => {
  session = null;
  $('activeGame').classList.add('hidden');
  $('empty').classList.remove('hidden');
  $('report').classList.add('hidden');
  $('gameState').textContent = tr('ready');
  showStatus('');
});
document.querySelectorAll('[data-lang]').forEach(b =>
  b.addEventListener('click', () => {
    if (recognition) recognition.stop();
    cancelSpeech();
    setLang(b.dataset.lang);
  })
);
$('textSize').addEventListener('click', () => {
  const enabled = document.body.classList.toggle('large-text');
  $('textSize').setAttribute('aria-pressed', String(enabled));
  localStorage.setItem('scamsathi-large-text', String(enabled));
});
if (localStorage.getItem('scamsathi-large-text') === 'true') {
  document.body.classList.add('large-text');
}
$('shareApp').addEventListener('click', async () => {
  const text =
    lang === 'fr'
      ? 'Conseil ScamSathi : ne partagez jamais votre PIN UPI ou un code OTP. En cas de fraude financière, appelez le 1930.'
      : lang === 'hi'
        ? 'ScamSathi सुझाव: UPI PIN या OTP साझा न करें। ऑनलाइन वित्तीय धोखाधड़ी में 1930 पर कॉल करें।'
        : 'ScamSathi tip: never share a UPI PIN or OTP. For online financial fraud in India, call 1930.';
  try {
    if (navigator.share) await navigator.share({ title: 'ScamSathi', text, url: location.href });
    else await navigator.clipboard.writeText(`${text} ${location.href}`);
    $('scanStatus').textContent = tr('shareDone');
  } catch (e) {
    if (e.name !== 'AbortError') $('scanStatus').textContent = tr('shareError');
  }
});
// Family quiz progress.
let quizIndex = 0;
let quizScore = 0;
/** Shows the current quiz question, or the final score. */
function showQuiz() {
  const area = $('quizArea');
  area.classList.remove('hidden');
  area.replaceChildren();
  if (quizIndex >= QUIZ_LENGTH) {
    const h = document.createElement('h4');
    h.textContent = `${tr('quizScore')}: ${quizScore}/${QUIZ_LENGTH}`;
    const p = document.createElement('p');
    p.textContent = quizScore >= 4 ? tr('quizBadge') : tr('quizCopy');
    area.append(h, p);
    return;
  }
  const [question, answers, correct] = quizData[lang][quizIndex];
  const h = document.createElement('h4');
  h.textContent = `${quizIndex + 1}/${QUIZ_LENGTH} · ${question}`;
  const opts = document.createElement('div');
  opts.className = 'quiz-options';
  answers.forEach((answer, index) => {
    const b = document.createElement('button');
    b.className = 'secondary';
    b.type = 'button';
    b.textContent = answer;
    b.onclick = () => {
      if (index === correct) quizScore++;
      quizIndex++;
      showQuiz();
    };
    opts.append(b);
  });
  area.append(h, opts);
}
$('startQuiz').addEventListener('click', () => {
  quizIndex = 0;
  quizScore = 0;
  showQuiz();
});
fetch(`${API_BASE}/api/status`)
  .then(r => r.json())
  .then(x => {
    $('connection').textContent = x.configured ? tr('ready') : tr('apiOffline');
  })
  .catch(() => {
    $('connection').textContent = tr('apiOffline');
  });
setLang('en');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}
