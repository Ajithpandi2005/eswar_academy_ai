import { store } from '../../config/store.js';
import { cleanPhone, cleanString } from '../../utils/sanitize.js';
import { dispatchCoachNotification } from '../notifications/coachNotificationService.js';
import {
  checkAndConsumeGlobalOpenAiCap,
  checkAndConsumeWhatsAppSenderAiQuota,
} from '../rateLimitService.js';

const TAMIL_REGEX = /[\u0B80-\u0BFF]/;

function countMessageLinks(text) {
  return (String(text || '').match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi) || []).length;
}

function detectCourse(text) {
  const lower = text.toLowerCase();
  if (/(^|\b)(1|police|tnusrb|si|constable|போலீஸ்|காவலர்)(\b|$)/i.test(lower)) return 'Police';
  if (/(^|\b)(2|army|agniveer|defence|ராணுவம்|ஆர்மி)(\b|$)/i.test(lower)) return 'Army';
  if (/(^|\b)(3|ssc|gd|chsl|cgl|எஸ்எஸ்சி)(\b|$)/i.test(lower)) return 'SSC';
  return null;
}

function detectLanguagePreference(text, currentLang = 'English') {
  if (TAMIL_REGEX.test(text) || /\b(tamil|தமிழ்)\b/i.test(text)) return 'Tamil';
  if (/\b(english|ஆங்கிலம்)\b/i.test(text)) return 'English';
  return currentLang;
}

function isGreeting(text) {
  return /^(hi|hello|hey|vanakkam|namaste|start|menu|வணக்கம்|ஹலோ|ஆரம்பம்)[\s!.]*$/i.test(
    text.trim()
  );
}

function wantsHumanHandoff(text) {
  return /(human|staff|person|agent|counselor|counsellor|call me|talk to|speak to|ஆலோசகர்|பணியாளர்|பேச|தொடர்பு|மனிதர்)/i.test(
    text
  );
}

function wantsEnquiryFlow(text) {
  return /(register|enquir|enquiry|join|admission form|apply|enroll|பெயர் பதிவு|விசாரணை|சேர)/i.test(
    text
  );
}

function isYes(text) {
  return /^(yes|y|ok|okay|sure|agree|confirm|accept|ஆம்|சரி|ஒப்புக்கொள்கிறேன்)\b/i.test(
    text.trim()
  );
}

function isNo(text) {
  return /^(no|n|cancel|stop|decline|வேண்டாம்|இல்லை|ரத்து)\b/i.test(text.trim());
}

function extractPhoneCandidate(text) {
  const digits = text.replace(/[^\d+]/g, '');
  if (digits.replace(/\D/g, '').length >= 8 && digits.replace(/\D/g, '').length <= 15) {
    return cleanPhone(text);
  }
  return null;
}

function buildWelcomeReply(lang) {
  if (lang === 'Tamil') {
    return (
      'வணக்கம்! ESWAR ARMY AND POLICE ACADEMY-க்கு வரவேற்கிறோம்.\n' +
      'Welcome to ESWAR ARMY AND POLICE ACADEMY!\n\n' +
      'எந்தப் பயிற்சி பற்றிய விவரம் வேண்டும்?\n' +
      '1. Police Training (போலீஸ் பயிற்சி)\n' +
      '2. Army Training (ராணுவப் பயிற்சி)\n' +
      '3. SSC Coaching (SSC பயிற்சி)\n\n' +
      'பயிற்சி பெயரைத் தேர்வு செய்யவும் அல்லது "பணியாளருடன் பேச" எனத் தட்டச்சு செய்யவும்.'
    );
  }
  return (
    'வணக்கம்! ESWAR ARMY AND POLICE ACADEMY-க்கு வரவேற்கிறோம்.\n' +
    'Welcome to ESWAR ARMY AND POLICE ACADEMY!\n\n' +
    'Which training programme would you like to know about?\n' +
    '1. Police Training\n' +
    '2. Army Training\n' +
    '3. SSC Coaching\n\n' +
    'Reply with a course name, ask about fees/timings/location, or type "talk to staff" for human support.'
  );
}

function formatCourseDetails(courseKey, settings, lang) {
  const c = settings.courses?.[courseKey] || {};
  const labels = {
    Police: { en: 'Police Training', ta: 'போலீஸ் பயிற்சி (Police Training)' },
    Army: { en: 'Army Training', ta: 'ராணுவப் பயிற்சி (Army Training)' },
    SSC: { en: 'SSC Coaching', ta: 'SSC பயிற்சி (SSC Coaching)' },
  }[courseKey];

  if (lang === 'Tamil') {
    const desc =
      c.descriptionTa ||
      c.descriptionEn ||
      'விரிவான பாடத்திட்ட விவரங்கள் அகாடமி குழுவால் உறுதிப்படுத்தப்படும்.';
    const elig = c.eligibilityTa || c.eligibilityEn || 'அகாடமி குழுவால் உறுதிப்படுத்தப்படும்.';
    const fees = c.fees || 'விரைவில் உறுதிப்படுத்தப்படும் (To be confirmed by academy)';
    const timings = c.batchTimings || 'அகாடமி குழுவால் உறுதிப்படுத்தப்படும்.';

    return (
      `📌 ${labels.ta}\n` +
      `• விளக்கம்: ${desc}\n` +
      `• தகுதி: ${elig}\n` +
      `• கட்டணம்: ${fees}\n` +
      `• வகுப்பு நேரங்கள்: ${timings}\n\n` +
      'இந்தப் பயிற்சிக்கு உங்கள் enquiry-ஐ பதிவு செய்யலாமா? "ஆம்" அல்லது உங்கள் பெயரைப் பகிரவும்.'
    );
  }

  const desc =
    c.descriptionEn || 'Detailed curriculum details will be confirmed by the academy team.';
  const elig = c.eligibilityEn || 'To be confirmed by the academy team.';
  const fees = c.fees || 'To be confirmed by the academy team.';
  const timings = c.batchTimings || 'To be confirmed by the academy team.';

  return (
    `📌 ${labels.en}\n` +
    `• Overview: ${desc}\n` +
    `• Eligibility: ${elig}\n` +
    `• Fees: ${fees}\n` +
    `• Batch timings: ${timings}\n\n` +
    'Would you like to register an enquiry for this course? Reply "Yes" or share your name to begin.'
  );
}

function answerGroundedTopic(text, settings, lang) {
  const lower = text.toLowerCase();

  if (/(hostel|food|stay|room|mess|accommodation|ஹாஸ்டல்|உணவு|தங்கும்)/i.test(lower)) {
    return lang === 'Tamil'
      ? '🏠 தங்கும் வசதி (Hostel & Food): அகாடமி மாணவர்களுக்கான தங்கும் விடுதி மற்றும் உணவு வசதி விவரங்கள் (கிடைக்கும் நிலை & கட்டணம்) தற்போதைய பேட்ச் இடங்களைப் பொறுத்து நிர்வாகக் குழுவால் உறுதிப்படுத்தப்படும்.\n\nஉங்கள் விவரங்களைப் பதிவு செய்ய "பெயர் பதிவு செய்ய" எனத் தட்டச்சு செய்யவும் அல்லது "பணியாளருடன் பேச" எனக் கேளுங்கள்.'
      : '🏠 Hostel & Food Facility: Hostel accommodation and mess availability/charges depend on current batch intake and are confirmed directly by our academy team.\n\nType "Register" to request callback details or "Talk to staff" to speak with us directly.';
  }

  if (/(physical|height|weight|chest|medical|fitness|rope|jump|pull.?up|உடற்தகுதி|உயரம்|மார்பு)/i.test(lower)) {
    return lang === 'Tamil'
      ? '💪 உடற்தகுதி & தேர்வுத் தகுதிகள்:\n• 1600 மீ / நீண்ட தூர ஓட்டம், புல்-அப்ஸ், கயிறு ஏறுதல், நீளம் தாண்டுதல் மற்றும் முழு PET/PST பயிற்சி மைதானத்தில் நேரடியாக அளிக்கப்படும்.\n• உயரம், மார்பளவு மற்றும் மருத்துவத் தகுதிகள் அந்தந்த Police (TNUSRB), Army (Agniveer), SSC தேர்வு அறிவிப்பின்படி மதிப்பீடு செய்யப்படும்.\n\nஉங்கள் தகுதியை அறிய "பெயர் பதிவு செய்ய" எனத் தட்டச்சு செய்யவும்!'
      : '💪 Physical & PET/PST Standards:\n• Structured ground coaching covers timed 1600m runs, pull-ups, rope climb, long jump & endurance drills.\n• Exact height, chest, and medical criteria follow official Police (TNUSRB), Indian Army (Agniveer) & SSC notifications.\n\nShare your enquiry ("Register") so our coaches can guide your eligibility assessment!';
  }

  if (/(schedule|routine|workout|daily|ground|1600|running|அட்டவணை|மைதான|ஓட்டம்)/i.test(lower)) {
    const hours = settings.openingHours;
    return lang === 'Tamil'
      ? `🏃 தினசரி பயிற்சி அட்டவணை:\n• அதிகாலை மைதானப் பயிற்சி: வார்ம்-அப், 1600 மீ / 5 கி.மீ ஓட்டம், புல்-அப்ஸ், வலிமை & ஸ்டாமினா பயிற்சிகள்.\n• எழுத்துத் தேர்வு & வழிகாட்டுதல்: Police, Army & SSC பாடத்திட்ட வகுப்புகள் மற்றும் மாதிரித் தேர்வுகள்.\n• அகாடமி நேரம்: ${hours || 'நிர்வாகத்தால் உறுதிப்படுத்தப்படும்'}.\n\nபேட்ச் நேரங்களை அறிய "பெயர் பதிவு செய்ய" எனத் தட்டச்சு செய்யவும்.`
      : `🏃 Daily Training Schedule:\n• Morning Ground Session: Warm-up drills, timed 1600m/endurance running, pull-ups & conditioning.\n• Classroom Prep: Focused written exam guidance & weekly assessments for Police, Army & SSC.\n• Opening Hours: ${hours || 'To be confirmed by academy team'}.\n\nType "Register" to receive the exact current batch timetable!`;
  }

  if (/(document|documents|certificate|aadhaar|photo|ஆவணம்|ஆவணங்கள்|சான்றிதழ்)/i.test(lower)) {
    const adm = settings.admissionProcess;
    return lang === 'Tamil'
      ? `📄 சேர்க்கைக்குத் தேவையான பொது ஆவணங்கள்:\n• கல்வித் தகுதிச் சான்றிதழ்கள் (10th / 12th / Degree Marksheet)\n• ஆதார் அட்டை (Aadhaar Card / ID Proof)\n• பாஸ்போர்ட் அளவு புகைப்படங்கள்\n${adm ? `• சேர்க்கை விவரம்: ${adm}\n` : ''}• முழுமையான ஆவணப் பட்டியல் சேர்க்கையின் போது எங்கள் குழுவால் உறுதிப்படுத்தப்படும்.`
      : `📄 Common Documents for Admission Verification:\n• Educational certificates / marksheets (10th, 12th, or Degree)\n• Aadhaar Card or valid Government Photo ID\n• Recent passport-size photographs\n${adm ? `• Admission Note: ${adm}\n` : ''}• Final required checklist for your chosen batch will be confirmed by our academy staff.`;
  }

  if (/(fee|fees|cost|price|charge|கட்டணம்|பீஸ்)/i.test(lower)) {
    const policeFee = settings.courses?.Police?.fees;
    const armyFee = settings.courses?.Army?.fees;
    const sscFee = settings.courses?.SSC?.fees;
    if (!policeFee && !armyFee && !sscFee) {
      return lang === 'Tamil'
        ? 'பயிற்சிக் கட்டண விவரங்கள் இன்னும் அகாடமி நிர்வாகத்தால் உறுதிப்படுத்தப்படவில்லை. உங்கள் பெயர் மற்றும் தொலைபேசி எண்ணைப் பகிர்ந்தால் எங்கள் குழு உங்களுக்குத் தெரிவிக்கும்.'
        : 'Training fees have not been published yet and will be confirmed directly by the academy team. Share your enquiry details and our staff will confirm the latest fees.';
    }
    return lang === 'Tamil'
      ? `கட்டண விவரம்:\n• Police: ${policeFee || 'உறுதிப்படுத்தப்படும்'}\n• Army: ${armyFee || 'உறுதிப்படுத்தப்படும்'}\n• SSC: ${sscFee || 'உறுதிப்படுத்தப்படும்'}`
      : `Confirmed Fees:\n• Police: ${policeFee || 'To be confirmed'}\n• Army: ${armyFee || 'To be confirmed'}\n• SSC: ${sscFee || 'To be confirmed'}`;
  }

  if (/(time|timing|schedule|batch|hours|open|நேரம்|வகுப்பு)/i.test(lower)) {
    const pTime = settings.courses?.Police?.batchTimings;
    const aTime = settings.courses?.Army?.batchTimings;
    const sTime = settings.courses?.SSC?.batchTimings;
    const hours = settings.openingHours;
    if (!pTime && !aTime && !sTime && !hours) {
      return lang === 'Tamil'
        ? 'வகுப்பு நேரங்கள் மற்றும் திறந்திருக்கும் நேரங்களை எங்கள் அகாடமி குழு உறுதிப்படுத்தும். விசாரணை பதிவு செய்ய "பதிவு" எனத் தட்டச்சு செய்யவும்.'
        : 'Batch days, timings, and opening hours will be confirmed by the academy team. Type "register" to leave your contact details for confirmation.';
    }
    return lang === 'Tamil'
      ? `நேர விவரங்கள்:\n• திறந்திருக்கும் நேரம்: ${hours || 'உறுதிப்படுத்தப்படும்'}\n• Police: ${pTime || 'உறுதிப்படுத்தப்படும்'}\n• Army: ${aTime || 'உறுதிப்படுத்தப்படும்'}\n• SSC: ${sTime || 'உறுதிப்படுத்தப்படும்'}`
      : `Schedule Information:\n• Opening hours: ${hours || 'To be confirmed'}\n• Police batches: ${pTime || 'To be confirmed'}\n• Army batches: ${aTime || 'To be confirmed'}\n• SSC batches: ${sTime || 'To be confirmed'}`;
  }

  if (/(location|address|map|where|direction|landmark|இடம்|முகவரி|மேப்)/i.test(lower)) {
    const addr = settings.address
      ? `${settings.address}${settings.landmark ? ` (${settings.landmark})` : ''}`
      : lang === 'Tamil'
        ? 'சரியான முகவரி மற்றும் அடையாளச் சின்னம் அகாடமி குழுவால் உறுதிப்படுத்தப்படும்.'
        : 'Exact postal address and landmark will be confirmed by the academy team.';
    return lang === 'Tamil'
      ? `📍 ${settings.academyName}\nGoogle Maps: ${settings.googleMapsUrl}\nமுகவரி: ${addr}`
      : `📍 ${settings.academyName}\nGoogle Maps: ${settings.googleMapsUrl}\nAddress: ${addr}`;
  }

  if (/(admission|join|eligib|சேர்க்கை|தகுதி)/i.test(lower)) {
    if (settings.admissionProcess) {
      return lang === 'Tamil'
        ? `சேர்க்கை செயல்முறை: ${settings.admissionProcess}`
        : `Admission process: ${settings.admissionProcess}`;
    }
    return lang === 'Tamil'
      ? 'சேர்க்கை செயல்முறை மற்றும் தேவையான ஆவணங்களை எங்கள் அகாடமி குழு உறுதிப்படுத்தும். உங்கள் enquiry-ஐ பதிவு செய்ய விரும்புகிறீர்களா?'
      : 'Admission process, eligibility, and required documents will be confirmed by the academy team. Would you like to register an enquiry?';
  }

  if (/(guarantee|job|selection|pass|100%|உத்தரவாதம்|வேலை)/i.test(lower)) {
    return lang === 'Tamil'
      ? 'ESWAR ARMY AND POLICE ACADEMY பயிற்சி மற்றும் வழிகாட்டுதலை மட்டுமே வழங்குகிறது. அரசுத் தேர்வு அல்லது பணி நியமனத்திற்கு நாங்கள் உத்தரவாதம் அளிக்க முடியாது.'
      : 'ESWAR ARMY AND POLICE ACADEMY provides structured training and preparation. We cannot promise or guarantee government recruitment, selection, or exam results.';
  }

  // Fallback to admin-configured FAQs after specific topic checks
  if (Array.isArray(settings.faqs)) {
    const ignored = new Set([
      'training',
      'coaching',
      'academy',
      'course',
      'details',
      'about',
      'what',
      'which',
      'when',
      'where',
      'பயிற்சி',
      'அகாடமி',
      'என்ன',
    ]);
    for (const faq of settings.faqs) {
      const qCombined = `${faq.questionEn} ${faq.questionTa}`.toLowerCase();
      const words = lower
        .split(/[\s,?.!&/]+/)
        .filter((w) => w.length > 3 && !ignored.has(w));
      if (words.length > 0 && words.some((w) => qCombined.includes(w))) {
        const q = lang === 'Tamil' && faq.questionTa ? faq.questionTa : faq.questionEn;
        const a = lang === 'Tamil' && faq.answerTa ? faq.answerTa : faq.answerEn;
        return `${q}\n${a}`;
      }
    }
  }

  return null;
}

const DEFAULT_OPENAI_HISTORY_LIMIT = 10;
const DEFAULT_OPENAI_MAX_TOKENS = 320;
const DEFAULT_OPENAI_TIMEOUT_MS = 8000;
const OPENAI_MAX_RETRIES = 1;

function parseBoundedIntEnv(name, fallback, min, max) {
  const parsed = Number(process.env[name]);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

async function tryOpenAIReply({ text, settings, conversation, lang }) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return { capReached: false, reply: null };

  const capResult = await checkAndConsumeGlobalOpenAiCap({
    firestore: store.firestore,
  });
  if (!capResult.allowed) {
    return { capReached: true, reply: null };
  }

  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
  const historyLimit = parseBoundedIntEnv(
    'CHAT_OPENAI_HISTORY_LIMIT',
    DEFAULT_OPENAI_HISTORY_LIMIT,
    1,
    15
  );
  const maxTokens = parseBoundedIntEnv(
    'CHAT_OPENAI_MAX_TOKENS',
    DEFAULT_OPENAI_MAX_TOKENS,
    60,
    500
  );
  const timeoutMs = parseBoundedIntEnv(
    'CHAT_OPENAI_TIMEOUT_MS',
    DEFAULT_OPENAI_TIMEOUT_MS,
    2000,
    15000
  );

  const systemPrompt = [
    `You are the official bilingual (Tamil and English) WhatsApp/Web AI Enquiry Assistant for ${settings.academyName}.`,
    'STRICT GROUNDING RULES:',
    '1. ONLY state academy facts provided in the JSON below. NEVER invent fees, batch timings, postal address, eligibility, vacancies, or phone numbers.',
    '2. If a requested detail is blank/empty in the JSON, clearly state that the academy team will confirm it.',
    '3. NEVER promise or guarantee government recruitment, selection, jobs, or exam results.',
    '4. Respond warmly and concisely in the user’s preferred language (' + lang + ').',
    '5. Offer to collect their enquiry (name, WhatsApp number, preferred course: Police/Army/SSC, area/town, and consent) or connect them to human staff.',
    'CONFIRMED ACADEMY SETTINGS JSON:',
    JSON.stringify({
      academyName: settings.academyName,
      googleMapsUrl: settings.googleMapsUrl,
      address: settings.address,
      landmark: settings.landmark,
      openingHours: settings.openingHours,
      whatsappNumber: settings.whatsappNumber,
      humanSupportContact: settings.humanSupportContact,
      admissionProcess: settings.admissionProcess,
      courses: settings.courses,
      faqs: settings.faqs,
    }),
  ].join('\n');

  const recentMessages = (conversation.messages || [])
    .slice(-historyLimit)
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: cleanString(String(m.text || ''), 500),
    }))
    .filter((m) => m.content);

  const payload = JSON.stringify({
    model,
    temperature: 0.2,
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: systemPrompt },
      ...recentMessages,
      { role: 'user', content: text },
    ],
  });

  for (let attempt = 0; attempt <= OPENAI_MAX_RETRIES; attempt += 1) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: payload,
      });

      if (resp.ok) {
        const data = await resp.json();
        return {
          capReached: false,
          reply: data.choices?.[0]?.message?.content?.trim() || null,
        };
      }

      const retryable = resp.status === 429 || resp.status >= 500;
      console.warn('[OpenAI] Non-OK response:', { status: resp.status, attempt });
      if (!retryable || attempt >= OPENAI_MAX_RETRIES) {
        return { capReached: false, reply: null };
      }
    } catch (err) {
      console.warn('[OpenAI] Request failed:', {
        attempt,
        name: err?.name,
        message: err?.message,
      });
      if (attempt >= OPENAI_MAX_RETRIES) {
        return { capReached: false, reply: null };
      }
    }
    await new Promise((r) => setTimeout(r, 300));
  }

  return { capReached: false, reply: null };
}

export async function handleChatMessage({
  sessionId,
  messageText,
  channel = 'web',
  preferredLanguage,
  externalMessageId = null,
}) {
  const cleanText = cleanString(messageText, channel === 'web' ? 500 : 1000);
  if (!cleanText) {
    const err = new Error('Message text is required');
    err.statusCode = 400;
    throw err;
  }

  const settings = await store.getSettings();
  let conversation = await store.getConversation(sessionId);

  if (!conversation) {
    conversation = await store.upsertConversation(sessionId, {
      channel,
      language: preferredLanguage || detectLanguagePreference(cleanText, 'English'),
      draftEnquiry: {
        step: 'idle',
        course: '',
        studentName: '',
        phone: '',
        areaOrTown: '',
        age: null,
        message: '',
      },
      messages: [],
    });
  }

  const lang = preferredLanguage || detectLanguagePreference(cleanText, conversation.language || 'English');
  const messages = [...(conversation.messages || [])];
  messages.push({
    role: 'user',
    text: cleanText,
    timestamp: new Date().toISOString(),
    externalMessageId,
  });

  let reply = '';
  let draft = { ...(conversation.draftEnquiry || { step: 'idle' }) };
  let selectedCourse = conversation.selectedCourse || null;
  let humanHandoffRequested = Boolean(conversation.humanHandoffRequested);
  let enquiryId = conversation.enquiryId || null;

  // Check if chatbot is disabled by admin
  if (!settings.chatbotEnabled) {
    reply =
      lang === 'Tamil'
        ? 'தற்போது தானியங்கி AI உதவியாளர் நிர்வாகியால் இடைநிறுத்தப்பட்டுள்ளது. தயவுசெய்து இணையதள விசாரணைப் படிவத்தைப் பயன்படுத்தவும் அல்லது எங்கள் பணியாளர்களின் அழைப்பிற்காகக் காத்திருக்கவும்.'
        : 'The automated AI assistant is currently paused by the academy admin. Please submit your details using the enquiry form on this page so our staff can contact you.';
    messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
    const updated = await store.upsertConversation(sessionId, {
      language: lang,
      messages,
    });
    return { reply, conversation: updated, chatbotEnabled: false };
  }

  // Refuse messages containing > 2 links before prompt/OpenAI
  const linkCount = countMessageLinks(cleanText);
  if (linkCount > 2) {
    console.warn('[ChatSpam] Blocked message with >2 links', { channel, linkCount });
    reply =
      lang === 'Tamil'
        ? 'பாதுகாப்பு காரணங்களுக்காக, ஒரு செய்தியில் அதிகபட்சமாக 2 இணையதள இணைப்புகள் (links) மட்டுமே அனுமதிக்கப்படும். தயவுசெய்து இணைப்புகளை நீக்கி உங்கள் கேள்வியைக் கேட்கவும் அல்லது விசாரணைப் படிவத்தைப் பயன்படுத்தவும்.'
        : 'For security reasons, messages with more than 2 links cannot be processed. Please resend your question without extra links or use our student enquiry form.';
    messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });
    const updated = await store.upsertConversation(sessionId, {
      channel,
      language: lang,
      selectedCourse,
      humanHandoffRequested,
      enquiryId,
      draftEnquiry: draft,
      messages,
    });
    return {
      reply,
      conversation: updated,
      chatbotEnabled: true,
      enquirySaved: Boolean(enquiryId && draft.step === 'idle'),
    };
  }

  // Human handoff request at any step
  if (wantsHumanHandoff(cleanText)) {
    humanHandoffRequested = true;
    if (enquiryId) {
      await store.updateEnquiry(enquiryId, { humanHandoffRequested: true });
    }
    const staffContact = settings.humanSupportContact
      ? `\n${lang === 'Tamil' ? 'பணியாளர் தொடர்பு' : 'Staff contact'}: ${settings.humanSupportContact}`
      : '';

    if (draft.studentName && draft.phone) {
      reply =
        lang === 'Tamil'
          ? `உங்கள் கோரிக்கை பணியாளர் உதவிக்காகக் குறிக்கப்பட்டுள்ளது. எங்கள் குழு விரைவில் உங்களைத் தொடர்பு கொள்ளும்.${staffContact}`
          : `Your conversation has been flagged for human staff support. Our academy team will reach out to you soon.${staffContact}`;
    } else {
      draft.step = 'ask_name';
      if (!draft.course) draft.course = selectedCourse || 'General';
      reply =
        lang === 'Tamil'
          ? `நிச்சயமாக! எங்கள் அகாடமி பணியாளர் உங்களைத் தொடர்பு கொள்ள ஏற்பாடு செய்கிறேன்.${staffContact}\nமுதலில் உங்கள் பெயரைச் சொல்லுங்கள்.`
          : `Certainly! I have flagged this chat for our human support staff.${staffContact}\nPlease share your name so our team can reach back to you.`;
    }
  } else if (draft.step === 'confirm_start') {
    const anotherCourse = detectCourse(cleanText);
    const topicAnswer = answerGroundedTopic(cleanText, settings, lang);
    if (isNo(cleanText)) {
      draft.step = 'idle';
      reply =
        lang === 'Tamil'
          ? 'சரி! வேறு ஏதேனும் தகவல் வேண்டுமானால் கேளுங்கள்.'
          : 'No problem! Ask about any other course, location, or type "talk to staff" anytime.';
    } else if (isYes(cleanText)) {
      draft.step = 'ask_name';
      reply =
        lang === 'Tamil'
          ? 'நல்லது! உங்கள் பெயரைச் சொல்லுங்கள்.'
          : 'Great! Please share your full name.';
    } else if (anotherCourse && !topicAnswer) {
      selectedCourse = anotherCourse;
      draft.course = anotherCourse;
      reply = formatCourseDetails(anotherCourse, settings, lang);
    } else if (topicAnswer) {
      draft.step = 'idle';
      reply = topicAnswer;
    } else if (cleanText.length >= 2 && cleanText.length <= 80 && !isGreeting(cleanText)) {
      draft.studentName = cleanString(cleanText, 120);
      draft.step = 'ask_phone';
      reply =
        lang === 'Tamil'
          ? `நன்றி ${draft.studentName}! தொடர்பு கொள்ள உங்கள் WhatsApp அல்லது தொலைபேசி எண்ணைப் பகிரவும்.`
          : `Thank you, ${draft.studentName}! Please share your WhatsApp or phone number.`;
    } else {
      draft.step = 'idle';
      reply = buildWelcomeReply(lang);
    }
  } else if (draft.step === 'ask_course') {
    const course = detectCourse(cleanText);
    if (course) {
      selectedCourse = course;
      draft.course = course;
      draft.step = 'ask_name';
      reply =
        lang === 'Tamil'
          ? `நிச்சயமாக! ${course} Training பற்றிய உங்கள் enquiry-ஐ பதிவு செய்ய உதவுகிறேன்.\nஉங்கள் பெயரைச் சொல்லுங்கள்.`
          : `Sure! I can help register your enquiry about ${course} Training.\nPlease share your full name.`;
    } else if (isNo(cleanText)) {
      draft.step = 'idle';
      reply =
        lang === 'Tamil'
          ? 'சரி! வேறு ஏதேனும் தகவல் வேண்டுமானால் கேளுங்கள்.'
          : 'No problem! Let me know if you have any other questions about Police, Army, or SSC training.';
    } else {
      reply =
        lang === 'Tamil'
          ? 'தயவுசெய்து 1 (Police), 2 (Army), அல்லது 3 (SSC) ஆகியவற்றில் ஒன்றைத் தேர்வு செய்யவும்.'
          : 'Please choose one of the programmes: Police, Army, or SSC.';
    }
  } else if (draft.step === 'ask_name') {
    if (isNo(cleanText)) {
      draft.step = 'idle';
      reply =
        lang === 'Tamil'
          ? 'விசாரணைப் பதிவு ரத்து செய்யப்பட்டது. எப்போது வேண்டுமானாலும் மீண்டும் கேட்கலாம்.'
          : 'Enquiry registration cancelled. Feel free to ask anything else!';
    } else {
      draft.studentName = cleanString(cleanText, 120);
      draft.step = 'ask_phone';
      reply =
        lang === 'Tamil'
          ? `நன்றி ${draft.studentName}! தொடர்பு கொள்ள உங்கள் WhatsApp அல்லது தொலைபேசி எண்ணைப் பகிரவும்.`
          : `Thank you, ${draft.studentName}! Please share your WhatsApp or phone number so our academy team can contact you.`;
    }
  } else if (draft.step === 'ask_phone') {
    const phone = extractPhoneCandidate(cleanText);
    if (!phone) {
      reply =
        lang === 'Tamil'
          ? 'தயவுசெய்து சரியான 10 இலக்க தொலைபேசி / WhatsApp எண்ணை உள்ளிடவும்.'
          : 'Please enter a valid phone or WhatsApp number (at least 8 digits).';
    } else {
      draft.phone = phone;
      draft.step = 'ask_area';
      reply =
        lang === 'Tamil'
          ? 'நீங்கள் எந்த ஊர் அல்லது பகுதியிலிருந்து வருகிறீர்கள்?'
          : 'Which town or area are you from?';
    }
  } else if (draft.step === 'ask_area') {
    draft.areaOrTown = cleanString(cleanText, 120);
    draft.step = 'ask_consent';
    reply =
      lang === 'Tamil'
        ? `உங்கள் விவரங்களைச் சரிபார்க்கவும்:\n• பெயர்: ${draft.studentName}\n• எண்: ${draft.phone}\n• பயிற்சி: ${draft.course || 'General'}\n• ஊர்: ${draft.areaOrTown}\n\nஅகாடமி குழு உங்களைத் தொடர்பு கொள்ள உங்கள் விவரங்களைச் சேமிக்க சம்மதிக்கிறீர்களா? ("ஆம்" / "இல்லை")`
        : `Please confirm your details:\n• Name: ${draft.studentName}\n• Phone: ${draft.phone}\n• Course: ${draft.course || 'General'}\n• Area/Town: ${draft.areaOrTown}\n\nDo you consent to ESWAR ARMY AND POLICE ACADEMY storing these details to follow up on your enquiry? (Reply "Yes" or "No")`;
  } else if (draft.step === 'ask_consent') {
    if (isYes(cleanText)) {
      const created = await store.createEnquiry({
        studentName: draft.studentName,
        phone: draft.phone,
        course: draft.course || selectedCourse || 'General',
        areaOrTown: draft.areaOrTown,
        preferredLanguage: lang,
        message: draft.message || `Chat enquiry (${channel})`,
        consentGiven: true,
        status: 'New',
        source: channel === 'whatsapp' ? 'WhatsApp' : 'AI Chatbot',
        humanHandoffRequested,
        conversationId: sessionId,
      });
      enquiryId = created._id;
      void dispatchCoachNotification(created, settings).catch((err) => {
        console.error('[CoachNotify] AI/WA chat dispatch error:', err);
      });
      draft = {
        step: 'idle',
        course: '',
        studentName: '',
        phone: '',
        areaOrTown: '',
        age: null,
        message: '',
      };
      reply =
        lang === 'Tamil'
          ? 'நன்றி! உங்கள் enquiry வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. ESWAR ARMY AND POLICE ACADEMY குழு விரைவில் உங்களைத் தொடர்பு கொண்டு கட்டணம் மற்றும் வகுப்பு நேரங்களை உறுதிப்படுத்தும்.'
          : 'Thank you! Your enquiry has been saved. The ESWAR ARMY AND POLICE ACADEMY team will contact you shortly to confirm programme details, fees, and batch timings.';
    } else if (isNo(cleanText)) {
      draft = { step: 'idle', course: '', studentName: '', phone: '', areaOrTown: '', age: null, message: '' };
      reply =
        lang === 'Tamil'
          ? 'சரி, உங்கள் சம்மதம் இல்லாமல் நாங்கள் தனிப்பட்ட விவரங்களைச் சேமிக்கவில்லை. வேறு தகவல் தேவைப்பட்டால் கேளுங்கள்.'
          : 'Understood — we have not stored your contact details. You can still ask general questions anytime.';
    } else {
      reply =
        lang === 'Tamil'
          ? 'உங்கள் விவரங்களைச் சேமிக்க "ஆம்" அல்லது ரத்து செய்ய "இல்லை" எனத் தட்டச்சு செய்யவும்.'
          : 'Please reply "Yes" to consent and save your enquiry, or "No" to cancel.';
    }
  } else {
    // Idle state
    const detectedCourse = detectCourse(cleanText);
    const groundedAnswer = answerGroundedTopic(cleanText, settings, lang);

    if (isGreeting(cleanText)) {
      reply = buildWelcomeReply(lang);
    } else if (detectedCourse && !groundedAnswer) {
      selectedCourse = detectedCourse;
      draft.course = detectedCourse;
      reply = formatCourseDetails(detectedCourse, settings, lang);
      // Wait for user confirmation ("Yes" or name) if they want to register
      draft.step = 'confirm_start';
    } else if (wantsEnquiryFlow(cleanText)) {
      if (selectedCourse) {
        draft.course = selectedCourse;
        draft.step = 'ask_name';
        reply =
          lang === 'Tamil'
            ? `நிச்சயமாக! ${selectedCourse} Training பற்றிய உங்கள் enquiry-ஐ பதிவு செய்ய உங்கள் பெயரைச் சொல்லுங்கள்.`
            : `Sure! Let's register your enquiry for ${selectedCourse} Training. Please share your full name.`;
      } else {
        draft.step = 'ask_course';
        reply =
          lang === 'Tamil'
            ? 'எந்தப் பயிற்சிக்கு enquiry பதிவு செய்ய வேண்டும்?\n1. Police Training\n2. Army Training\n3. SSC Coaching'
            : 'Which training programme would you like to enquire about?\n1. Police Training\n2. Army Training\n3. SSC Coaching';
      }
    } else if (groundedAnswer) {
      reply = groundedAnswer;
    } else {
      let handleViaOpenAi = true;

      if (channel === 'whatsapp') {
        const senderId = String(sessionId || '').startsWith('wa:')
          ? String(sessionId).slice(3)
          : String(sessionId || '');
        const waQuota = await checkAndConsumeWhatsAppSenderAiQuota({
          firestore: store.firestore,
          senderId,
        });
        if (!waQuota.allowed) {
          handleViaOpenAi = false;
          if (!waQuota.shouldNotify) {
            return {
              reply: '',
              suppressReply: true,
              conversation,
              chatbotEnabled: true,
              enquirySaved: Boolean(enquiryId && draft.step === 'idle'),
            };
          }
          reply =
            lang === 'Tamil'
              ? 'நீங்கள் பல கேள்விகளை அனுப்பியுள்ளீர்கள். சற்று நேரம் கழித்து மீண்டும் முயற்சிக்கவும், அல்லது நேரடி உதவிக்கு "பணியாளருடன் பேச" எனத் தட்டச்சு செய்யவும்.'
              : 'You have reached the hourly AI reply limit on WhatsApp. Please try again later, or type "register" to submit your enquiry to our team.';
        }
      }

      if (handleViaOpenAi) {
        const openAiResult = await tryOpenAIReply({
          text: cleanText,
          settings,
          conversation,
          lang,
        });
        if (openAiResult.capReached) {
          reply =
            lang === 'Tamil'
              ? 'இன்றைய தானியங்கி AI பதில்களின் வரம்பு முடிந்துவிட்டது. தயவுசெய்து இணையதளத்தில் உள்ள விசாரணைப் படிவத்தை (Enquiry Form) பயன்படுத்தவும், அல்லது Police, Army, SSC எனத் தட்டச்சு செய்யவும்.'
              : 'Our automated AI assistant has reached today’s daily limit. Please submit your details using our Student Enquiry Form (or type "register", "Police", "Army", or "SSC") and our team will assist you directly.';
        } else if (openAiResult.reply) {
          reply = openAiResult.reply;
        } else {
          reply =
            lang === 'Tamil'
              ? 'இந்தத் தகவல் எங்கள் உறுதிப்படுத்தப்பட்ட தரவுகளில் இல்லை. எங்கள் அகாடமி குழு இதை உறுதிப்படுத்தும். பயிற்சி விவரங்களுக்கு Police, Army, அல்லது SSC எனத் தட்டச்சு செய்யவும் அல்லது "பணியாளருடன் பேச" எனக் கேளுங்கள்.'
              : 'I can only share verified academy information, and our team will confirm this detail for you. Ask about Police, Army, SSC, location, or type "register" to leave an enquiry (or "talk to staff" for human assistance).';
        }
      }
    }
  }

  messages.push({ role: 'assistant', text: reply, timestamp: new Date().toISOString() });

  const updated = await store.upsertConversation(sessionId, {
    channel,
    language: lang,
    selectedCourse,
    humanHandoffRequested,
    enquiryId,
    draftEnquiry: draft,
    messages,
  });

  return {
    reply,
    conversation: updated,
    chatbotEnabled: true,
    enquirySaved: Boolean(enquiryId && draft.step === 'idle'),
  };
}
