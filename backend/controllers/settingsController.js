import crypto from 'node:crypto';
import { store } from '../config/store.js';
import { cleanPhone, cleanString } from '../utils/sanitize.js';

function stripPrivateCoachFields(settings) {
  if (!settings) return settings;
  const {
    coachNotificationPhone: _phone,
    coachNtfyTopic: _topic,
    coachWebhookUrl: _hook,
    ...publicSafe
  } = settings;
  return publicSafe;
}

export async function getPublicSettings(_req, res) {
  try {
    const settings = await store.getSettings();
    return res.json({ settings: stripPrivateCoachFields(settings) });
  } catch (err) {
    console.error('[Settings] Get failed:', err);
    return res.status(500).json({ error: 'Unable to load academy settings.' });
  }
}

export async function getAdminSettings(_req, res) {
  try {
    const settings = await store.getSettings();
    return res.json({ settings });
  } catch (err) {
    console.error('[Settings] Admin get failed:', err);
    return res.status(500).json({ error: 'Unable to load admin settings.' });
  }
}

export async function updateAdminSettings(req, res) {
  try {
    const body = req.body || {};
    const current = await store.getSettings();

    const sanitizeCourse = (key) => {
      const incoming = body.courses?.[key] || {};
      const existing = current.courses?.[key] || {};
      return {
        descriptionEn:
          incoming.descriptionEn !== undefined
            ? cleanString(incoming.descriptionEn, 1000)
            : existing.descriptionEn || '',
        descriptionTa:
          incoming.descriptionTa !== undefined
            ? cleanString(incoming.descriptionTa, 1000)
            : existing.descriptionTa || '',
        eligibilityEn:
          incoming.eligibilityEn !== undefined
            ? cleanString(incoming.eligibilityEn, 500)
            : existing.eligibilityEn || '',
        eligibilityTa:
          incoming.eligibilityTa !== undefined
            ? cleanString(incoming.eligibilityTa, 500)
            : existing.eligibilityTa || '',
        fees: incoming.fees !== undefined ? cleanString(incoming.fees, 250) : existing.fees || '',
        batchTimings:
          incoming.batchTimings !== undefined
            ? cleanString(incoming.batchTimings, 250)
            : existing.batchTimings || '',
      };
    };

    const sanitizedFaqs = Array.isArray(body.faqs)
      ? body.faqs
          .slice(0, 30)
          .map((f) => ({
            id: cleanString(f.id, 64) || crypto.randomUUID(),
            questionEn: cleanString(f.questionEn, 300),
            questionTa: cleanString(f.questionTa, 300),
            answerEn: cleanString(f.answerEn, 1000),
            answerTa: cleanString(f.answerTa, 1000),
          }))
          .filter((f) => f.questionEn && f.answerEn)
      : current.faqs || [];

    const updates = {
      academyName:
        body.academyName !== undefined
          ? cleanString(body.academyName, 160) || current.academyName
          : current.academyName,
      googleMapsUrl:
        body.googleMapsUrl !== undefined
          ? cleanString(body.googleMapsUrl, 300) || current.googleMapsUrl
          : current.googleMapsUrl,
      address: body.address !== undefined ? cleanString(body.address, 400) : current.address,
      landmark: body.landmark !== undefined ? cleanString(body.landmark, 200) : current.landmark,
      openingHours:
        body.openingHours !== undefined ? cleanString(body.openingHours, 200) : current.openingHours,
      whatsappNumber:
        body.whatsappNumber !== undefined
          ? cleanPhone(body.whatsappNumber)
          : current.whatsappNumber,
      humanSupportContact:
        body.humanSupportContact !== undefined
          ? cleanString(body.humanSupportContact, 200)
          : current.humanSupportContact,
      admissionProcess:
        body.admissionProcess !== undefined
          ? cleanString(body.admissionProcess, 1000)
          : current.admissionProcess,
      chatbotEnabled:
        body.chatbotEnabled !== undefined
          ? Boolean(body.chatbotEnabled)
          : Boolean(current.chatbotEnabled),
      coachNotificationEnabled:
        body.coachNotificationEnabled !== undefined
          ? Boolean(body.coachNotificationEnabled)
          : current.coachNotificationEnabled !== false,
      coachNotificationPhone:
        body.coachNotificationPhone !== undefined
          ? cleanPhone(body.coachNotificationPhone)
          : current.coachNotificationPhone || '',
      coachNtfyTopic:
        body.coachNtfyTopic !== undefined
          ? cleanString(body.coachNtfyTopic, 100)
          : current.coachNtfyTopic || '',
      coachWebhookUrl:
        body.coachWebhookUrl !== undefined
          ? cleanString(body.coachWebhookUrl, 400)
          : current.coachWebhookUrl || '',
      courses: {
        Police: sanitizeCourse('Police'),
        Army: sanitizeCourse('Army'),
        SSC: sanitizeCourse('SSC'),
      },
      faqs: sanitizedFaqs,
    };

    const saved = await store.updateSettings(updates);
    return res.json({ settings: saved });
  } catch (err) {
    console.error('[Settings] Update failed:', err);
    return res.status(500).json({ error: 'Unable to save academy settings.' });
  }
}
