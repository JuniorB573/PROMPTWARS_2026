'use strict';
/* exported copy, sampleMessages, quizData */
// Localized content (English, French, Hindi) shared with app.js, which is loaded right after.

/** Interface strings, keyed by language then by `data-i18n` key. */
const copy = {
  en: {
    detectorMode: 'Scam detector',
    simMode: 'Simulation game',
    reanalyzeLanguage: 'Run the analysis again to get results in this language.',
    detectorTitle: 'Check a suspicious message',
    detectorCopy:
      'Paste an SMS, chat, or email. The AI will point to evidence, suggest a safe response, and let you practise what to do next.',
    scanLabel: 'Suspicious message',
    privacyNote:
      'Remove names and personal details first. ScamSathi masks likely PAN, UPI IDs or emails, links and long numbers before sending the sanitized message to the configured AI provider. AI can be wrong; verify through an independent official channel.',
    scanPlaceholder: 'Paste the message here…',
    analyze: 'Analyze message',
    analyzing: 'Analyzing carefully…',
    risk: 'Risk assessment',
    low: 'Lower risk',
    medium: 'Needs caution',
    high: 'High risk',
    uncertain: 'Unclear — verify independently',
    evidence: 'Warning signs found',
    safeReply: 'A safer response',
    clarificationLabel: 'Add context to this analysis',
    clarificationPlaceholder: 'Answer the AI’s question…',
    continueAnalysis: 'Continue analysis',
    clarificationLimit:
      'You have added two clarifications. Start a new analysis to check another message.',
    noSignals: 'No separate warning signs were confirmed in this message.',
    promptMethod: 'How the AI checks it',
    practice: 'Practise with this message',
    emptyScan: 'Paste a message to analyze.',
    scanError: 'Could not analyze this message. Please try again.',
    navHow: 'How it works',
    navTrain: 'Training arena',
    eyebrow: 'AI scam detector and simulation trainer',
    heroTitle: 'Check the message.<br><span class="gradient">Practise your response.</span>',
    heroCopy:
      'Paste a suspicious message to see its warning signs and get a safer reply. Then practise handling the same pressure in an AI-generated simulation.',
    cta: 'Check a suspicious message →',
    learn: 'See how it works',
    trust1: 'No real money involved',
    trust2: 'Every scenario generated live',
    preview: 'Live simulation preview',
    live: 'AI ACTIVE',
    simulator: 'SIMULATOR',
    previewScammer: 'Your payment is on hold. Verify your account now or access may be restricted.',
    previewPlayer: 'I’ll contact my bank using the number on its official website.',
    previewReply: 'Are you sure? This needs to be handled right away.',
    resistance: 'Scam resistance',
    howEyebrow: 'BUILT FOR REAL PRACTICE',
    howTitle: 'From suspicious message to safer response.',
    howCopy:
      'Check a suspicious message first, then practise responding in a separate AI simulation. Afterwards, an AI coach reviews your choices and helps you build safer habits.',
    f1Title: 'Check suspicious messages',
    f1Copy:
      'Paste a suspicious message to see the warning signs, understand why they matter, and get a safer response.',
    f2Title: 'Practise your response',
    f2Copy:
      'Turn the message into a fictional practice scenario and try a safer response without real-world risk.',
    f3Title: 'A conversation that adapts',
    f3Copy:
      'The simulated character adjusts to your replies, helping you practise staying calm under pressure.',
    f4Title: 'Learn from your choices',
    f4Copy:
      'An AI coach reviews your decisions, explains risk signals, and suggests practical next steps.',
    arenaEyebrow: 'CHECK, PRACTISE, LEARN',
    arenaTitle: 'Scam defense lab',
    arenaCopy:
      'Start by checking a suspicious message, then switch to the simulation mode to practise handling the pressure.',
    setupTitle: 'Set up your session',
    setupCopy: 'Pick what you want to practise.',
    topicLabel: 'Scenario type',
    topicMixed: 'Surprise me',
    topicPayment: 'Payment or refund',
    topicAccount: 'Account security',
    topicJob: 'Job or prize offer',
    topicSupport: 'Impersonation or support',
    difficultyLabel: 'Difficulty',
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    expert: 'Expert',
    difficultyHint: 'Higher difficulty means subtler pressure tactics.',
    safety:
      'Safety first: never type real passwords, one-time codes, PINs, account details or contact information.',
    start: 'Generate a scenario',
    gameTitle: 'SIMULATION',
    ready: 'Ready when you are',
    emptyTitle: 'Your next scenario is waiting.',
    emptyCopy: 'Start a session and the AI will build a unique conversation for you.',
    replyPlaceholder: 'Write your reply…',
    send: 'Send',
    dictate: '🎙 Dictate',
    stopDictation: '■ Stop dictation',
    listen: '🔊 Listen',
    listenAnalysis: '🔊 Listen to analysis',
    listenCoach: '🔊 Listen to coach',
    stopListen: '■ Stop reading',
    voiceUnsupported: 'Voice dictation is not supported in this browser.',
    voiceError: 'Microphone access failed. Check your browser permissions.',
    listening: 'Listening… speak now.',
    finish: 'Finish & get feedback',
    newRound: 'New round',
    footerTag: 'AI engineering for safer decisions',
    footerNote: 'Educational simulation only. Scenarios are fictional and generated by AI.',
    starting: 'AI is creating a scenario…',
    thinking: 'The AI is thinking…',
    judging: 'Your AI coach is reviewing the conversation…',
    scenarioError: 'The AI could not create a scenario. Check the server setup and try again.',
    replyError: 'The AI reply failed. Your message is still here; try again.',
    reportError: 'Could not generate feedback. You can retry.',
    maxTurns: 'You have reached the practice limit. Finish to see your feedback.',
    playing: 'Conversation in progress',
    done: 'Session reviewed',
    safe: 'Safer choice',
    risky: 'Risk signal',
    scoreLabel: 'SCAM RESISTANCE',
    summary: 'Coach summary',
    signals: 'Signals in this conversation',
    tips: 'What to do next',
    transcript: 'Your decisions',
    again: 'Try another scenario',
    noReplies: 'Send at least one reply before asking for feedback.',
    apiOffline: 'AI service unavailable. Check the Cloudflare Worker and API configuration.',
    working: 'Working…'
  },
  fr: {
    detectorMode: 'Détecteur d’arnaques',
    simMode: 'Jeu de simulation',
    reanalyzeLanguage: 'Relancez l’analyse pour obtenir le résultat dans cette langue.',
    detectorTitle: 'Vérifier un message suspect',
    detectorCopy:
      'Collez un SMS, un message de discussion ou un courriel. L’IA montrera les indices, proposera une réponse prudente et vous permettra de vous entraîner.',
    scanLabel: 'Message suspect',
    privacyNote:
      'Retirez d’abord les noms et données personnelles. ScamSathi masque les PAN probables, identifiants UPI ou courriels, liens et longs numéros avant d’envoyer le texte filtré au fournisseur IA. L’IA peut se tromper : vérifiez par un canal officiel indépendant.',
    scanPlaceholder: 'Collez le message ici…',
    analyze: 'Analyser le message',
    analyzing: 'Analyse en cours…',
    risk: 'Évaluation du risque',
    low: 'Risque plutôt faible',
    medium: 'Prudence recommandée',
    high: 'Risque élevé',
    uncertain: 'Douteux — vérifiez par un autre canal',
    evidence: 'Signaux d’alerte repérés',
    safeReply: 'Réponse plus prudente',
    clarificationLabel: 'Préciser cette analyse',
    clarificationPlaceholder: 'Répondez à la question de l’IA…',
    continueAnalysis: 'Poursuivre l’analyse',
    clarificationLimit:
      'Deux précisions ont été ajoutées. Lancez une nouvelle analyse pour vérifier un autre message.',
    noSignals: 'Aucun signal d’alerte distinct n’a été confirmé dans ce message.',
    promptMethod: 'Comment l’IA procède',
    practice: 'S’entraîner avec ce message',
    emptyScan: 'Collez un message à analyser.',
    scanError: 'Analyse impossible. Veuillez réessayer.',
    navHow: 'Comment ça marche',
    navTrain: 'Arène d’entraînement',
    eyebrow: 'Détecteur d’arnaques et simulateur avec IA',
    heroTitle: 'Vérifiez le message.<br><span class="gradient">Entraînez votre réponse.</span>',
    heroCopy:
      'Collez un message suspect pour voir les signaux d’alerte et obtenir une réponse prudente. Puis entraînez-vous à gérer la même pression dans une simulation créée par l’IA.',
    cta: 'Vérifier un message suspect →',
    learn: 'Voir comment ça marche',
    trust1: 'Aucun argent réel en jeu',
    trust2: 'Chaque scénario est généré en direct',
    preview: 'Aperçu de simulation',
    live: 'IA ACTIVE',
    simulator: 'SIMULATEUR',
    previewScammer:
      'Votre paiement est bloqué. Vérifiez votre compte maintenant ou votre accès pourrait être suspendu.',
    previewPlayer: 'Je vais appeler ma banque avec le numéro de son site officiel.',
    previewReply: 'Vous êtes sûr ? Il faut régler cela tout de suite.',
    resistance: 'Résistance aux arnaques',
    howEyebrow: 'L’ENTRAÎNEMENT PAR LA PRATIQUE',
    howTitle: 'Du message suspect à une réponse plus sûre.',
    howCopy:
      'Vérifiez d’abord un message suspect, puis entraînez-vous à y répondre dans un mode de simulation distinct. Ensuite, un coach IA analyse vos choix et vous aide à adopter de meilleurs réflexes.',
    f1Title: 'Vérifier les messages suspects',
    f1Copy:
      'Collez un message suspect pour repérer les signaux d’alerte, comprendre leur importance et obtenir une réponse plus prudente.',
    f2Title: 'S’entraîner à répondre',
    f2Copy:
      'Transformez le message en scénario fictif et essayez une réponse plus sûre, sans risque réel.',
    f3Title: 'Une conversation qui s’adapte',
    f3Copy:
      'Le personnage simulé réagit à vos réponses pour vous entraîner à garder votre calme face à la pression.',
    f4Title: 'Tirer des leçons de vos choix',
    f4Copy:
      'Un coach IA analyse vos décisions, explique les signaux de risque et suggère des gestes concrets pour la suite.',
    arenaEyebrow: 'VÉRIFIER, S’ENTRAÎNER, APPRENDRE',
    arenaTitle: 'Atelier anti-arnaques',
    arenaCopy:
      'Commencez par vérifier un message suspect, puis passez au mode simulation pour vous entraîner à gérer la pression.',
    setupTitle: 'Préparez votre partie',
    setupCopy: 'Choisissez ce que vous voulez travailler.',
    topicLabel: 'Type de scénario',
    topicMixed: 'Surprenez-moi',
    topicPayment: 'Paiement ou remboursement',
    topicAccount: 'Sécurité d’un compte',
    topicJob: 'Offre d’emploi ou prix',
    topicSupport: 'Usurpation ou assistance',
    difficultyLabel: 'Difficulté',
    beginner: 'Débutant',
    intermediate: 'Intermédiaire',
    expert: 'Expert',
    difficultyHint: 'À un niveau élevé, les tactiques de pression sont plus subtiles.',
    safety:
      'Sécurité : ne saisissez jamais de vrais mots de passe, codes à usage unique, PIN, coordonnées bancaires ou informations de contact.',
    start: 'Générer un scénario',
    gameTitle: 'SIMULATION',
    ready: 'Prêt quand vous l’êtes',
    emptyTitle: 'Votre prochain scénario vous attend.',
    emptyCopy: 'Lancez une partie : l’IA créera une conversation unique.',
    replyPlaceholder: 'Écrivez votre réponse…',
    send: 'Envoyer',
    dictate: '🎙 Dicter',
    stopDictation: '■ Arrêter la dictée',
    listen: '🔊 Écouter',
    listenAnalysis: '🔊 Écouter l’analyse',
    listenCoach: '🔊 Écouter le bilan',
    stopListen: '■ Arrêter la lecture',
    voiceUnsupported: 'La dictée vocale n’est pas prise en charge par ce navigateur.',
    voiceError: 'Accès au microphone impossible. Vérifiez les autorisations du navigateur.',
    listening: 'Écoute en cours… parlez maintenant.',
    finish: 'Terminer et voir le bilan',
    newRound: 'Nouvelle partie',
    footerTag: 'L’ingénierie IA au service de choix plus sûrs',
    footerNote: 'Simulation éducative. Les scénarios sont fictifs et générés par l’IA.',
    starting: 'L’IA crée un scénario…',
    thinking: 'L’IA réfléchit…',
    judging: 'Votre coach IA analyse la conversation…',
    scenarioError: 'L’IA n’a pas pu créer de scénario. Vérifiez le serveur et réessayez.',
    replyError: 'La réponse de l’IA a échoué. Votre texte est conservé ; réessayez.',
    reportError: 'Impossible de générer le bilan. Vous pouvez réessayer.',
    maxTurns: 'Vous avez atteint la limite de réponses. Terminez pour voir votre bilan.',
    playing: 'Conversation en cours',
    done: 'Partie analysée',
    safe: 'Choix prudent',
    risky: 'Signal de risque',
    scoreLabel: 'RÉSISTANCE AUX ARNAQUES',
    summary: 'Résumé du coach',
    signals: 'Signaux repérés',
    tips: 'Les bons réflexes',
    transcript: 'Vos décisions',
    again: 'Essayer un autre scénario',
    noReplies: 'Envoyez au moins une réponse avant de demander le bilan.',
    apiOffline:
      'Le service IA ne répond pas. Vérifiez le déploiement du Worker Cloudflare et sa configuration API.',
    working: 'En cours…'
  }
};
copy.hi = {
  detectorMode: 'घोटाला जाँच',
  simMode: 'अभ्यास सिमुलेशन',
  reanalyzeLanguage: 'इस भाषा में परिणाम पाने के लिए विश्लेषण फिर चलाएँ।',
  detectorTitle: 'संदिग्ध संदेश जाँचें',
  detectorCopy: 'SMS, चैट या ईमेल का पाठ डालें। AI संकेत बताएगा, सुरक्षित जवाब सुझाएगा और आगे अभ्यास करने देगा।',
  scanLabel: 'संदिग्ध संदेश',
  privacyNote:
    'पहले नाम और निजी जानकारी हटाएँ। भेजने से पहले ScamSathi संभावित PAN, UPI ID या ईमेल, लिंक और लंबे नंबर छिपाता है। छाँटा हुआ संदेश AI प्रदाता को भेजा जाता है। परिणाम गलत हो सकते हैं; आधिकारिक माध्यम से जाँचें।',
  scanPlaceholder: 'संदेश यहाँ डालें…',
  analyze: 'संदेश का विश्लेषण',
  analyzing: 'ध्यान से विश्लेषण हो रहा है…',
  risk: 'जोखिम आकलन',
  low: 'कम जोखिम',
  medium: 'सावधानी रखें',
  high: 'उच्च जोखिम',
  uncertain: 'स्पष्ट नहीं — अलग से जाँचें',
  evidence: 'चेतावनी के संकेत',
  safeReply: 'सुरक्षित जवाब',
  clarificationLabel: 'विश्लेषण के लिए संदर्भ जोड़ें',
  clarificationPlaceholder: 'AI के प्रश्न का उत्तर दें…',
  continueAnalysis: 'विश्लेषण जारी रखें',
  clarificationLimit: 'दो अतिरिक्त जानकारी दी गई हैं। दूसरे संदेश के लिए नया विश्लेषण शुरू करें।',
  noSignals: 'इस संदेश में कोई अलग चेतावनी संकेत नहीं मिला।',
  promptMethod: 'AI कैसे जाँचता है',
  practice: 'इस संदेश के साथ अभ्यास करें',
  emptyScan: 'विश्लेषण के लिए संदेश डालें।',
  scanError: 'संदेश का विश्लेषण नहीं हो सका। फिर कोशिश करें।',
  navHow: 'यह कैसे काम करता है',
  navTrain: 'अभ्यास क्षेत्र',
  eyebrow: 'AI घोटाला जाँच और अभ्यास',
  heroTitle: 'संदेश जाँचें।<br><span class="gradient">जवाब का अभ्यास करें।</span>',
  heroCopy: 'पहले संदिग्ध संदेश जाँचें। फिर अलग काल्पनिक सिमुलेशन में अभ्यास करें और AI कोच से सीखें।',
  cta: 'संदिग्ध संदेश जाँचें →',
  learn: 'जानें कैसे काम करता है',
  trust1: 'कोई असली पैसा शामिल नहीं',
  trust2: 'अंग्रेज़ी, हिंदी और फ़्रेंच',
  preview: 'सिमुलेशन का नमूना',
  live: 'AI सक्रिय',
  simulator: 'सिमुलेटर',
  previewScammer: 'आपका भुगतान रुका है। अभी खाता सत्यापित करें वरना पहुँच बंद हो सकती है।',
  previewPlayer: 'मैं बैंक की आधिकारिक वेबसाइट पर दिए नंबर से संपर्क करूँगा।',
  previewReply: 'क्या आप निश्चित हैं? यह अभी करना ज़रूरी है।',
  resistance: 'घोटाला पहचानने की क्षमता',
  howEyebrow: 'अभ्यास से सीखें',
  howTitle: 'संदिग्ध संदेश से सुरक्षित जवाब तक।',
  howCopy:
    'पहले संदेश जाँचें, फिर अलग AI सिमुलेशन में जवाब का अभ्यास करें। AI कोच आपके विकल्प समझाता है और सुरक्षित आदतें बनाने में मदद करता है।',
  f1Title: 'संदिग्ध संदेश जाँचें',
  f1Copy: 'चेतावनी संकेत देखें, उनका महत्व समझें और सुरक्षित जवाब पाएँ।',
  f2Title: 'जवाब का अभ्यास करें',
  f2Copy: 'संदेश को काल्पनिक अभ्यास में बदलें और बिना असली जोखिम के जवाब आज़माएँ।',
  f3Title: 'बदलती बातचीत',
  f3Copy: 'काल्पनिक व्यक्ति आपके जवाबों पर प्रतिक्रिया देता है ताकि आप दबाव में शांत रहें।',
  f4Title: 'अपने विकल्पों से सीखें',
  f4Copy: 'AI कोच आपके निर्णयों और जोखिम संकेतों को समझाता है और अगले कदम सुझाता है।',
  arenaEyebrow: 'जाँचें, अभ्यास करें, सीखें',
  arenaTitle: 'घोटाला सुरक्षा अभ्यास',
  arenaCopy: 'पहले संदेश जाँचें, फिर दबाव से निपटने का अभ्यास करने के लिए सिमुलेशन चुनें।',
  setupTitle: 'अभ्यास तैयार करें',
  setupCopy: 'अभ्यास के लिए स्थिति चुनें।',
  topicLabel: 'स्थिति का प्रकार',
  topicMixed: 'कोई भी स्थिति',
  topicPayment: 'भुगतान या रिफंड',
  topicAccount: 'खाते की सुरक्षा',
  topicJob: 'नौकरी या पुरस्कार',
  topicSupport: 'नकली सहायता या पहचान',
  difficultyLabel: 'कठिनाई',
  beginner: 'शुरुआती',
  intermediate: 'मध्यम',
  expert: 'उन्नत',
  difficultyHint: 'उच्च स्तर पर दबाव के संकेत अधिक सूक्ष्म होते हैं।',
  safety: 'सुरक्षा: असली पासवर्ड, OTP, PIN, बैंक विवरण या संपर्क जानकारी कभी न डालें।',
  start: 'स्थिति बनाएँ',
  gameTitle: 'सिमुलेशन',
  ready: 'आपके तैयार होने पर',
  emptyTitle: 'आपकी अगली स्थिति तैयार है।',
  emptyCopy: 'शुरू करें और AI आपके लिए काल्पनिक बातचीत बनाएगा।',
  replyPlaceholder: 'अपना जवाब लिखें…',
  send: 'भेजें',
  dictate: '🎙 बोलकर लिखें',
  stopDictation: '■ बोलना रोकें',
  listen: '🔊 सुनें',
  listenAnalysis: '🔊 विश्लेषण सुनें',
  listenCoach: '🔊 कोच की समीक्षा सुनें',
  stopListen: '■ सुनना रोकें',
  voiceUnsupported: 'इस ब्राउज़र में आवाज़ की सुविधा उपलब्ध नहीं है।',
  voiceError: 'माइक्रोफ़ोन नहीं खुला। ब्राउज़र अनुमति जाँचें।',
  listening: 'सुन रहा है… अब बोलें।',
  finish: 'समाप्त करें और प्रतिक्रिया देखें',
  newRound: 'नई कोशिश',
  footerTag: 'PromptWars 2026 हैकाथॉन परियोजना',
  footerNote: 'केवल शैक्षिक मार्गदर्शन। सिमुलेशन काल्पनिक हैं और AI से गलती हो सकती है।',
  starting: 'AI स्थिति बना रहा है…',
  thinking: 'AI सोच रहा है…',
  judging: 'AI कोच बातचीत की समीक्षा कर रहा है…',
  scenarioError: 'AI स्थिति नहीं बना सका। सर्वर जाँचकर फिर कोशिश करें।',
  replyError: 'AI जवाब नहीं दे सका। आपका संदेश सुरक्षित है; फिर कोशिश करें।',
  reportError: 'प्रतिक्रिया नहीं बन सकी। फिर कोशिश करें।',
  maxTurns: 'अभ्यास की सीमा पूरी हुई। समीक्षा देखने के लिए समाप्त करें।',
  playing: 'बातचीत जारी है',
  done: 'सत्र की समीक्षा पूरी',
  safe: 'सुरक्षित विकल्प',
  risky: 'जोखिम संकेत',
  scoreLabel: 'घोटाला सुरक्षा',
  summary: 'कोच का सारांश',
  signals: 'बातचीत के संकेत',
  tips: 'आगे क्या करें',
  transcript: 'आपके निर्णय',
  again: 'दूसरा अभ्यास',
  noReplies: 'प्रतिक्रिया देखने से पहले कम से कम एक जवाब भेजें।',
  apiOffline: 'AI सेवा उपलब्ध नहीं है। Cloudflare Worker और API सेटिंग जाँचें।',
  working: 'काम जारी है…'
};
Object.assign(copy.en, {
  topicParcelFee: 'Parcel/customs fee',
  topicLoan: 'Loan app offer',
  topicInvestment: 'Investment or trading',
  topicElectricity: 'Electricity disconnection',
  topicIdentity: 'Aadhaar/PAN update',
  topicUpi: 'UPI or QR request',
  topicKyc: 'Fake KYC',
  topicJobDeposit: 'Task job deposit',
  topicDigitalArrest: 'Digital arrest threat',
  indiaNav: 'India safety',
  indiaEyebrow: 'INDIA-FIRST DIGITAL SAFETY',
  indiaTitle: 'Recognize the pressure. Check through official channels.',
  indiaCopy:
    'Built for families, students, job seekers and small businesses using UPI, messaging and online services.',
  patternUpiTitle: 'UPI and QR pressure',
  patternUpi:
    'A QR code or UPI PIN is not needed to receive money. Pause before approving a collect request.',
  officialNpcI: 'NPCI safety guidance ↗',
  patternKycTitle: 'Fake KYC or digital arrest',
  patternKyc:
    'Unexpected account deadlines or officials demanding secrecy, video calls or money deserve independent checks.',
  officialAdvisory: 'Government advisory ↗',
  patternJobTitle: 'Jobs, tasks and fees',
  patternJob:
    'Be cautious when a recruiter asks for a deposit, recharge or payment to unlock earnings.',
  reportedStats: '2025 reports to NCRP: job fraud 11,126; impersonation 23,252 ↗',
  reportTitle: 'Need help or want to report?',
  reportCopy:
    'If you lost money to online financial fraud in India, call 1930 promptly and report at the National Cyber Crime Reporting Portal. For suspicious calls, SMS or WhatsApp before a loss, use Chakshu on Sanchar Saathi.',
  cyberPortal: 'Cyber Crime Portal ↗',
  sancharPortal: 'Sanchar Saathi / Chakshu ↗',
  statsNote:
    'These are incidents reported to NCRP, not confirmed court findings. ScamSathi is an independent educational project.',
  quizTitle: 'Family safety quiz',
  quizCopy: 'Five quick questions. No account or personal information needed.',
  quizStart: 'Start the 5-question quiz',
  quizNext: 'Next question',
  quizDone: 'See my result',
  quizScore: 'Your result',
  quizBadge: 'Family Safety Champion',
  shareApp: 'Share ScamSathi',
  shareDone: 'Safety tip copied or shared.',
  shareError: 'Sharing failed. Please copy the link and try again.',
  textSize: 'A+ Text'
});
Object.assign(copy.fr, {
  topicParcelFee: 'Frais de colis ou douane',
  topicLoan: 'Offre de prêt ou application',
  topicInvestment: 'Investissement ou trading',
  topicElectricity: 'Menace de coupure d’électricité',
  topicIdentity: 'Mise à jour Aadhaar/PAN',
  topicUpi: 'Demande UPI ou QR',
  topicKyc: 'Faux KYC',
  topicJobDeposit: 'Dépôt pour une tâche',
  topicDigitalArrest: 'Menace d’arrestation numérique',
  indiaNav: 'Sécurité en Inde',
  indiaEyebrow: 'LA SÉCURITÉ NUMÉRIQUE EN INDE',
  indiaTitle: 'Repérez la pression. Vérifiez par les canaux officiels.',
  indiaCopy:
    'Pensé pour les familles, les étudiants, les personnes en recherche d’emploi et les petites entreprises qui utilisent UPI et les services en ligne.',
  patternUpiTitle: 'Pression autour d’UPI et des QR codes',
  patternUpi:
    'Un QR code ou un PIN UPI n’est pas nécessaire pour recevoir de l’argent. Faites une pause avant d’approuver une demande de paiement.',
  officialNpcI: 'Conseils de sécurité NPCI ↗',
  patternKycTitle: 'Faux KYC ou « arrestation numérique »',
  patternKyc:
    'Une échéance de compte inattendue ou un prétendu agent qui exige le secret, un appel vidéo ou de l’argent doit être vérifié indépendamment.',
  officialAdvisory: 'Avis officiel ↗',
  patternJobTitle: 'Emploi, tâches et frais',
  patternJob:
    'Méfiez-vous d’un recruteur qui demande un dépôt, une recharge ou un paiement pour débloquer des gains.',
  reportedStats: 'Signalements NCRP en 2025 : fraude à l’emploi 11 126 ; usurpation 23 252 ↗',
  reportTitle: 'Besoin d’aide ou envie de signaler ?',
  reportCopy:
    'Si vous avez perdu de l’argent dans une fraude financière en ligne en Inde, appelez rapidement le 1930 et signalez-la sur le portail national. Pour un appel, SMS ou WhatsApp suspect avant une perte, utilisez Chakshu sur Sanchar Saathi.',
  cyberPortal: 'Portail Cyber Crime ↗',
  sancharPortal: 'Sanchar Saathi / Chakshu ↗',
  statsNote:
    'Il s’agit de signalements reçus par le NCRP, pas de faits confirmés par un tribunal. ScamSathi est un projet éducatif indépendant.',
  quizTitle: 'Quiz familial de sécurité',
  quizCopy: 'Cinq questions rapides, sans compte ni renseignement personnel.',
  quizStart: 'Lancer le quiz de 5 questions',
  quizNext: 'Question suivante',
  quizDone: 'Voir mon résultat',
  quizScore: 'Votre résultat',
  quizBadge: 'Champion familial de la sécurité',
  shareApp: 'Partager ScamSathi',
  shareDone: 'Conseil copié ou partagé.',
  shareError: 'Le partage a échoué. Copiez le lien et réessayez.',
  textSize: 'A+ Texte'
});
Object.assign(copy.hi, {
  topicParcelFee: 'पार्सल/कस्टम शुल्क',
  topicLoan: 'लोन ऐप का प्रस्ताव',
  topicInvestment: 'निवेश या ट्रेडिंग',
  topicElectricity: 'बिजली कटने की धमकी',
  topicIdentity: 'आधार/PAN अपडेट',
  topicUpi: 'UPI या QR अनुरोध',
  topicKyc: 'नकली KYC',
  topicJobDeposit: 'काम के लिए जमा राशि',
  topicDigitalArrest: 'डिजिटल गिरफ्तारी की धमकी',
  indiaNav: 'भारत में सुरक्षा',
  indiaEyebrow: 'भारत के लिए डिजिटल सुरक्षा',
  indiaTitle: 'दबाव पहचानें। आधिकारिक माध्यम से जाँचें।',
  indiaCopy:
    'UPI और ऑनलाइन सेवाओं का उपयोग करने वाले परिवारों, विद्यार्थियों, नौकरी खोजने वालों और छोटे व्यवसायों के लिए।',
  patternUpiTitle: 'UPI और QR का दबाव',
  patternUpi: 'पैसे पाने के लिए QR स्कैन या UPI PIN की आवश्यकता नहीं होती। भुगतान अनुरोध मंज़ूर करने से पहले रुकें।',
  officialNpcI: 'NPCI सुरक्षा जानकारी ↗',
  patternKycTitle: 'नकली KYC या डिजिटल गिरफ्तारी',
  patternKyc:
    'खाते की अचानक समय-सीमा या गोपनीयता, वीडियो कॉल अथवा पैसे माँगने वाले अधिकारियों की स्वतंत्र जाँच करें।',
  officialAdvisory: 'सरकारी सलाह ↗',
  patternJobTitle: 'नौकरी, काम और शुल्क',
  patternJob: 'कमाई खोलने के लिए जमा, रिचार्ज या भुगतान माँगने वाले भर्तीकर्ता से सावधान रहें।',
  reportedStats: '2025 NCRP रिपोर्ट: नौकरी धोखाधड़ी 11,126; पहचान की नकल 23,252 ↗',
  reportTitle: 'मदद चाहिए या रिपोर्ट करना है?',
  reportCopy:
    'भारत में ऑनलाइन वित्तीय धोखाधड़ी में पैसा खोया हो तो जल्दी 1930 पर कॉल करें और राष्ट्रीय पोर्टल पर रिपोर्ट करें। नुकसान से पहले संदिग्ध कॉल, SMS या WhatsApp को Sanchar Saathi पर Chakshu में रिपोर्ट करें।',
  cyberPortal: 'साइबर अपराध पोर्टल ↗',
  sancharPortal: 'Sanchar Saathi / Chakshu ↗',
  statsNote: 'ये NCRP को मिली रिपोर्टें हैं, अदालत में सिद्ध मामले नहीं। ScamSathi एक स्वतंत्र शैक्षिक परियोजना है।',
  quizTitle: 'परिवार सुरक्षा क्विज़',
  quizCopy: 'पाँच छोटे सवाल। खाता या निजी जानकारी की ज़रूरत नहीं।',
  quizStart: '5 सवालों का क्विज़ शुरू करें',
  quizNext: 'अगला सवाल',
  quizDone: 'परिणाम देखें',
  quizScore: 'आपका परिणाम',
  quizBadge: 'परिवार सुरक्षा चैंपियन',
  shareApp: 'ScamSathi साझा करें',
  shareDone: 'सुरक्षा सुझाव कॉपी या साझा किया गया।',
  shareError: 'साझा नहीं हो सका। लिंक कॉपी करके फिर कोशिश करें।',
  textSize: 'A+ अक्षर'
});
Object.assign(copy.en, {
  exampleMetric: '(example)',
  previewScammer: 'Your KYC is pending. Update it now or your account may be blocked today.',
  previewPlayer: 'I’ll contact my bank using a number from its official website.',
  previewReply: 'Are you sure? This needs to be handled right away.',
  privacyNote:
    'ScamSathi masks likely PAN numbers, UPI IDs or emails, links and 9+ digit phone/account numbers before sending the cleaned text to its configured AI provider. ScamSathi does not store submitted messages. Remove personal details first; AI can be wrong, so verify through an independent official channel.',
  apiOffline: 'The service is temporarily unavailable. Please try again in a moment.',
  scenarioError: 'The service is temporarily unavailable. Please try again in a moment.',
  replyError: 'The service is temporarily unavailable. Please try again in a moment.',
  reportError: 'The service is temporarily unavailable. Please try again in a moment.',
  statsTitle: 'Official cyber-fraud reports',
  reportedStats:
    'From 2021–2025, more than 6.58 million financial-fraud complaints were reported on NCRP; the amount reported exceeded ₹55,050 crore.',
  statsSource: 'PIB, Ministry of Home Affairs, 21 July 2026 ↗',
  statsArchive: 'MHA parliamentary answers ↗',
  statsNote:
    'These are reported complaints, not court-proven cases; the reported amount is not a final verified loss.',
  jobPatternNote: 'ScamSathi uses fictional examples to help you practise spotting pressure.',
  projectNote: 'ScamSathi is an independent educational project.',
  samplesLabel: 'Quick test examples:',
  sampleKyc: 'Fake KYC (Hinglish)',
  sampleUpi: 'UPI QR trap',
  sampleArrest: 'Digital arrest',
  guardrailsTitle: 'How ScamSathi secures its AI prompts',
  guardrail1: 'Bounded 4-route AI API with strict JSON schema validation and length caps.',
  guardrail2:
    'Prompt-injection isolation: user messages are quoted as untrusted data, never instructions.',
  guardrail3:
    'Client + server PII redaction masks PAN, UPI IDs/emails, URLs, and 9+ digit phone/account numbers before forwarding.',
  guardrail4:
    'Understands Latin Hinglish and replies in natural English, Devanagari Hindi, or French.',
  clarificationHistory: 'Context added',
  emptyClarification: 'Type a short reply before continuing.',
  analysisUpdated: 'Analysis updated with your context',
  rateLimited: 'Too many requests in a short time. Please wait a few seconds and try again.'
});
Object.assign(copy.hi, {
  exampleMetric: '(उदाहरण)',
  previewScammer: 'आपका KYC अपडेट लंबित है। अभी अपडेट करें, वरना आज आपका खाता बंद हो सकता है।',
  previewPlayer: 'मैं बैंक की आधिकारिक वेबसाइट पर दिए नंबर से संपर्क करूँगा।',
  previewReply: 'क्या यह ज़रूरी है? इसे अभी करना होगा।',
  privacyNote:
    'भेजने से पहले ScamSathi संभावित PAN नंबर, UPI ID या ईमेल, लिंक और 9+ अंकों के फ़ोन/खाता नंबर छिपाता है। साफ़ किया गया संदेश चुने हुए AI प्रदाता को भेजा जाता है। ScamSathi संदेशों को स्वयं संग्रहित नहीं करता। पहले निजी जानकारी हटाएँ; AI गलत हो सकता है, इसलिए आधिकारिक माध्यम से जाँचें।',
  apiOffline: 'सेवा कुछ समय के लिए उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।',
  scenarioError: 'सेवा कुछ समय के लिए उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।',
  replyError: 'सेवा कुछ समय के लिए उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।',
  reportError: 'सेवा कुछ समय के लिए उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर कोशिश करें।',
  statsTitle: 'आधिकारिक साइबर धोखाधड़ी रिपोर्ट',
  reportedStats:
    '2021–2025 के दौरान NCRP पर वित्तीय धोखाधड़ी की 65.89 लाख से अधिक शिकायतें दर्ज हुईं; रिपोर्ट की गई राशि ₹55,050 करोड़ से अधिक थी।',
  statsSource: 'PIB, गृह मंत्रालय, 21 जुलाई 2026 ↗',
  statsArchive: 'गृह मंत्रालय के संसदीय उत्तर ↗',
  statsNote: 'ये दर्ज शिकायतें हैं, अदालत से सिद्ध मामले नहीं; रिपोर्ट की गई राशि अंतिम सत्यापित नुकसान नहीं है।',
  jobPatternNote: 'दबाव पहचानने का अभ्यास करने के लिए ScamSathi काल्पनिक उदाहरणों का उपयोग करता है।',
  projectNote: 'ScamSathi एक स्वतंत्र शैक्षिक परियोजना है।',
  samplesLabel: 'त्वरित उदाहरण:',
  sampleKyc: 'नकली KYC (Hinglish)',
  sampleUpi: 'UPI QR जाल',
  sampleArrest: 'डिजिटल गिरफ्तारी',
  guardrailsTitle: 'ScamSathi AI प्रॉम्प्ट को कैसे सुरक्षित रखता है',
  guardrail1: 'सीमित 4-रूट AI API, सख्त JSON स्कीमा जाँच और लंबाई सीमा के साथ।',
  guardrail2: 'प्रॉम्प्ट-इंजेक्शन सुरक्षा: उपयोगकर्ता संदेश को अविश्वसनीय डेटा माना जाता है, निर्देश नहीं।',
  guardrail3:
    'क्लाइंट + सर्वर पर PAN, UPI ID/ईमेल, लिंक और 9+ अंकों के फ़ोन/खाता नंबर भेजने से पहले छिपाए जाते हैं।',
  guardrail4: 'लैटिन Hinglish समझता है और अंग्रेज़ी, देवनागरी हिंदी या फ़्रेंच में जवाब देता है।',
  clarificationHistory: 'जोड़ा गया संदर्भ',
  emptyClarification: 'आगे बढ़ने से पहले कृपया थोड़ा संदर्भ लिखें।',
  analysisUpdated: 'आपके संदर्भ के साथ विश्लेषण अपडेट हो गया',
  rateLimited: 'थोड़े समय में बहुत अधिक अनुरोध भेजे गए हैं। कृपया कुछ सेकंड रुककर फिर कोशिश करें।'
});
Object.assign(copy.fr, {
  exampleMetric: '(exemple)',
  previewScammer:
    'Votre KYC est en attente. Mettez-le à jour maintenant, sinon votre compte pourrait être bloqué aujourd’hui.',
  previewPlayer: 'Je vais contacter ma banque au numéro indiqué sur son site officiel.',
  previewReply: 'Vous êtes sûr ? Il faut régler cela tout de suite.',
  privacyNote:
    'ScamSathi masque les PAN probables, identifiants UPI ou courriels, liens et numéros de téléphone/compte de 9+ chiffres avant d’envoyer le texte nettoyé à son fournisseur IA. ScamSathi ne conserve pas les messages soumis. Retirez d’abord les données personnelles ; l’IA peut se tromper, vérifiez par un canal officiel indépendant.',
  apiOffline: 'Le service est temporairement indisponible. Réessayez dans un instant.',
  scenarioError: 'Le service est temporairement indisponible. Réessayez dans un instant.',
  replyError: 'Le service est temporairement indisponible. Réessayez dans un instant.',
  reportError: 'Le service est temporairement indisponible. Réessayez dans un instant.',
  statsTitle: 'Signalements officiels de cyberfraude',
  reportedStats:
    'De 2021 à 2025, plus de 6,58 millions de plaintes pour fraude financière ont été signalées au NCRP ; le montant déclaré dépasse 55 050 crore ₹.',
  statsSource: 'PIB, ministère de l’Intérieur, 21 juillet 2026 ↗',
  statsArchive: 'Réponses parlementaires du MHA ↗',
  statsNote:
    'Il s’agit de plaintes signalées, pas de faits établis par un tribunal ; le montant déclaré n’est pas une perte finale vérifiée.',
  jobPatternNote:
    'ScamSathi utilise des exemples fictifs pour vous entraîner à repérer les pressions.',
  projectNote: 'ScamSathi est un projet éducatif indépendant.',
  samplesLabel: 'Exemples rapides :',
  sampleKyc: 'Faux KYC (Hinglish)',
  sampleUpi: 'Piège UPI QR',
  sampleArrest: 'Arrestation numérique',
  guardrailsTitle: 'Comment ScamSathi sécurise ses prompts IA',
  guardrail1: 'API IA bornée à 4 routes avec schéma JSON strict et limites de taille.',
  guardrail2:
    'Isolation anti-injection : les messages saisis sont traités comme données non fiables, jamais comme instructions.',
  guardrail3:
    'Masquage client + serveur des PAN, UPI/e-mails, liens et numéros à 9+ chiffres avant envoi au modèle.',
  guardrail4:
    'Comprend le Hinglish en alphabet latin et répond en anglais, hindi (devanagari) ou français.',
  clarificationHistory: 'Précisions ajoutées',
  emptyClarification: 'Écrivez une précision avant de poursuivre.',
  analysisUpdated: 'Analyse mise à jour avec votre précision',
  rateLimited: 'Trop de requêtes en peu de temps. Patientez quelques secondes puis réessayez.'
});
Object.assign(copy.en, {
  addAudio: '🎧 Add a voice message',
  addImage: '📷 Add a photo',
  clearMedia: 'Remove attachments',
  audioAttached: 'Voice message',
  imageAttached: 'Photo',
  privacyMediaNote:
    'Remove private details first. Text, voice and images are sent to the configured AI provider for analysis and are not stored by ScamSathi. AI may be wrong; verify through an independent official channel.',
  transcription: 'Audio transcription',
  mediaReady: 'Attachment ready',
  mediaTooLarge: 'Each file must be 5 MB or smaller.',
  mediaCombinedTooLarge: 'Combined attachments must be 8 MB or smaller.',
  mediaUnsupported:
    'This audio or image format is not supported. Choose MP3, WAV, M4A, OGG, WebM or a JPG, PNG, WebP image.',
  emptyScan: 'Enter text, dictate, add a voice message or attach a photo.',
  transcriptionTip: 'Check the transcript carefully; automatic transcription can make mistakes.'
});
Object.assign(copy.fr, {
  addAudio: '🎧 Ajouter un message vocal',
  addImage: '📷 Ajouter une photo',
  clearMedia: 'Retirer les pièces jointes',
  audioAttached: 'Message vocal',
  imageAttached: 'Photo',
  privacyMediaNote:
    'Retirez d’abord les données privées. Le texte, les vocaux et les images sont transmis au fournisseur IA configuré pour analyse et ne sont pas conservés par ScamSathi. L’IA peut se tromper : vérifiez par un canal officiel indépendant.',
  transcription: 'Transcription du vocal',
  mediaReady: 'Pièce jointe prête',
  mediaTooLarge: 'Chaque fichier doit faire 5 Mo maximum.',
  mediaCombinedTooLarge: 'Le total des pièces jointes doit être de 8 Mo maximum.',
  mediaUnsupported:
    'Ce format audio ou image n’est pas pris en charge. Choisissez MP3, WAV, M4A, OGG, WebM ou une image JPG, PNG, WebP.',
  emptyScan: 'Saisissez ou dictez un texte, ajoutez un vocal ou joignez une photo.',
  transcriptionTip:
    'Vérifiez la transcription : une transcription automatique peut contenir des erreurs.'
});
Object.assign(copy.hi, {
  addAudio: '🎧 वॉइस संदेश जोड़ें',
  addImage: '📷 फ़ोटो जोड़ें',
  clearMedia: 'अटैचमेंट हटाएँ',
  audioAttached: 'वॉइस संदेश',
  imageAttached: 'फ़ोटो',
  privacyMediaNote:
    'पहले निजी जानकारी हटाएँ। पाठ, आवाज़ और तस्वीरें विश्लेषण के लिए चुने हुए AI प्रदाता को भेजी जाती हैं और ScamSathi उन्हें सहेजता नहीं है। AI गलत हो सकता है; स्वतंत्र आधिकारिक माध्यम से जाँचें।',
  transcription: 'ऑडियो का लिखित रूप',
  mediaReady: 'अटैचमेंट तैयार',
  mediaTooLarge: 'हर फ़ाइल 5 MB या उससे छोटी होनी चाहिए।',
  mediaCombinedTooLarge: 'सभी अटैचमेंट का कुल आकार 8 MB या उससे कम होना चाहिए।',
  mediaUnsupported:
    'यह ऑडियो या तस्वीर का फ़ॉर्मैट समर्थित नहीं है। MP3, WAV, M4A, OGG, WebM या JPG, PNG, WebP तस्वीर चुनें।',
  emptyScan: 'पाठ लिखें या बोलें, वॉइस संदेश जोड़ें या तस्वीर लगाएँ।',
  transcriptionTip: 'लिखित रूप ध्यान से जाँचें; स्वचालित ट्रांसक्रिप्शन में गलती हो सकती है।'
});

/** Example suspicious messages for the detector's quick-test buttons. */
const sampleMessages = {
  en: {
    kyc: 'Aapka bank KYC pending hai. Aaj update nahi kiya to account block ho jayega. Click https://example.invalid/kyc or call 9876543210 immediately.',
    upi: 'Congratulations! You won ₹25000 cashback. Scan this QR code and enter your UPI PIN within 10 minutes to receive the money.',
    arrest:
      'Urgent Cyber Cell notice: your Aadhaar is linked to an illegal parcel. Stay on video call, tell no one, and transfer ₹50000 verification deposit now.'
  },
  hi: {
    kyc: 'Aapka bank KYC pending hai. Aaj update nahi kiya to account block ho jayega. Turant https://example.invalid/kyc kholen ya 9876543210 par call karein.',
    upi: 'बधाई हो! आपको ₹25000 कैशबैक मिला है। पैसा पाने के लिए अभी QR कोड स्कैन करें और अपना UPI PIN डालें।',
    arrest:
      'जरूरी सूचना: आपका आधार एक अवैध पार्सल केस से जुड़ा है। वीडियो कॉल पर रहें, किसी को न बताएं और ₹50000 जमा करें।'
  },
  fr: {
    kyc: 'Aapka bank KYC pending hai — votre vérification KYC expire aujourd’hui. Sans mise à jour sur https://example.invalid/kyc ou appel au 9876543210, votre compte sera bloqué.',
    upi: 'Félicitations ! Vous avez gagné ₹25000 de cashback. Scannez ce QR code et saisissez votre code PIN UPI pour recevoir la somme.',
    arrest:
      'Avis urgent de la cellule cyber : votre dossier est impliqué. Restez en appel vidéo, n’en parlez à personne et versez ₹50000 de caution.'
  }
};

/** Family quiz: [question, answers, index of the correct answer] per language. */
const quizData = {
  en: [
    [
      'Someone asks you to scan a QR code to receive money. What should you do?',
      [
        'Scan it and enter your PIN',
        'Pause; a PIN approves payment, not receipt',
        'Share your OTP'
      ],
      1
    ],
    [
      'A caller says you are under digital arrest.',
      ['Stay on video and pay', 'Keep it secret', 'End the call and verify independently'],
      2
    ],
    [
      'A job offer asks for a deposit to unlock tasks.',
      ['Pay quickly', 'Check the employer independently; do not pay', 'Send ID documents'],
      1
    ],
    [
      'You lost money to online financial fraud in India.',
      ['Call 1930 promptly and report online', 'Wait a week', 'Reply to the fraudster'],
      0
    ],
    [
      'A message says your account will close today.',
      ['Use its link', 'Use the official app/site you find yourself', 'Send your OTP'],
      1
    ]
  ],
  fr: [
    [
      'On vous demande de scanner un QR pour recevoir de l’argent.',
      [
        'Scannez et saisissez votre PIN',
        'Faites une pause : le PIN autorise un paiement, pas une réception',
        'Partagez votre OTP'
      ],
      1
    ],
    [
      'Un appelant vous annonce une arrestation numérique.',
      ['Restez en vidéo et payez', 'Gardez le secret', 'Raccrochez et vérifiez indépendamment'],
      2
    ],
    [
      'Une offre d’emploi exige un dépôt pour débloquer des tâches.',
      ['Payez vite', 'Vérifiez l’employeur et ne payez pas', 'Envoyez vos papiers'],
      1
    ],
    [
      'Vous avez perdu de l’argent dans une fraude en ligne en Inde.',
      [
        'Appelez rapidement le 1930 et signalez-la en ligne',
        'Attendez une semaine',
        'Répondez à l’escroc'
      ],
      0
    ],
    [
      'Un message annonce la fermeture du compte aujourd’hui.',
      [
        'Utilisez son lien',
        'Passez par l’application ou le site officiel trouvé vous-même',
        'Envoyez votre OTP'
      ],
      1
    ]
  ],
  hi: [
    [
      'पैसे पाने के लिए QR स्कैन करने को कहा जाए तो क्या करें?',
      ['स्कैन करके PIN डालें', 'रुकें: PIN भुगतान मंज़ूर करता है, पैसा पाने के लिए नहीं', 'OTP साझा करें'],
      1
    ],
    [
      'कोई कॉलर कहे कि आपको डिजिटल गिरफ्तारी हुई है।',
      ['वीडियो पर रहें और पैसे दें', 'इसे गुप्त रखें', 'कॉल काटें और स्वतंत्र रूप से जाँचें'],
      2
    ],
    [
      'नौकरी के लिए काम खोलने हेतु जमा राशि माँगी जाए।',
      ['तुरंत भुगतान करें', 'नियोक्ता की जाँच करें; भुगतान न करें', 'पहचान दस्तावेज़ भेजें'],
      1
    ],
    [
      'भारत में ऑनलाइन वित्तीय धोखाधड़ी में पैसा खोया।',
      ['जल्दी 1930 पर कॉल करके ऑनलाइन रिपोर्ट करें', 'एक सप्ताह प्रतीक्षा करें', 'धोखेबाज़ को जवाब दें'],
      0
    ],
    [
      'संदेश कहे कि आज ही खाता बंद होगा।',
      ['उसका लिंक खोलें', 'खुद खोजे आधिकारिक ऐप/वेबसाइट का उपयोग करें', 'OTP भेजें'],
      1
    ]
  ]
};
