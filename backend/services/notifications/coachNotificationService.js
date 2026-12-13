import { store } from '../../config/store.js';
import { isWhatsAppConfigured, sendWhatsAppTextMessage } from '../whatsapp/cloudApiService.js';

function formatCoachAlertText(enquiry, academyName = 'ESWAR ARMY AND POLICE ACADEMY') {
  const urgentTag = enquiry.humanHandoffRequested ? ' [STAFF CALLBACK REQUESTED]' : '';
  return [
    `🔔 New Student Enquiry — ${academyName}${urgentTag}`,
    `• Name: ${enquiry.studentName || 'N/A'}`,
    `• Phone/WhatsApp: ${enquiry.phone || 'N/A'}`,
    `• Course: ${enquiry.course || 'General'}`,
    enquiry.areaOrTown ? `• Area/Town: ${enquiry.areaOrTown}` : null,
    `• Source: ${enquiry.source || 'Website Form'} (${enquiry.preferredLanguage || 'English'})`,
    enquiry.message ? `• Message: ${enquiry.message}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function isSafeWebhookUrl(rawUrl = '') {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeNtfyTopic(rawTopic = '') {
  const cleaned = String(rawTopic || '').trim().replace(/^https?:\/\/ntfy\.sh\//i, '').replace(/^\/+/, '');
  if (!cleaned || !/^[a-zA-Z0-9_-]{4,80}$/.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export async function dispatchCoachNotification(enquiry, providedSettings = null, { isTest = false } = {}) {
  const settings = providedSettings || (await store.getSettings().catch(() => null)) || {};

  if (!isTest && settings.coachNotificationEnabled === false) {
    return { skipped: true, reason: 'disabled' };
  }

  const academyName = settings.academyName || 'ESWAR ARMY AND POLICE ACADEMY';
  const alertText = formatCoachAlertText(enquiry, academyName);
  const deliveryChannels = ['admin_portal'];
  const deliveryErrors = [];

  // 1. Optional Meta WhatsApp Cloud API alert directly to Coach's phone
  const coachPhone = String(
    settings.coachNotificationPhone || process.env.COACH_WHATSAPP_NUMBER || ''
  ).trim();
  if (isWhatsAppConfigured() && coachPhone) {
    try {
      const waResult = await sendWhatsAppTextMessage(coachPhone, alertText);
      if (waResult?.sent) {
        deliveryChannels.push('whatsapp');
      }
    } catch (err) {
      deliveryErrors.push(`whatsapp: ${err.message}`);
      console.warn('[CoachNotify] WhatsApp alert failed:', err.message);
    }
  }

  // 2. Optional Free Push Notification via ntfy.sh mobile app
  const ntfyTopic = normalizeNtfyTopic(settings.coachNtfyTopic || process.env.COACH_NTFY_TOPIC || '');
  if (ntfyTopic) {
    try {
      const ntfyResp = await fetch(`https://ntfy.sh/${encodeURIComponent(ntfyTopic)}`, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: {
          Title: `New ${enquiry.course || 'Academy'} Enquiry: ${enquiry.studentName || 'Student'}`,
          Priority: enquiry.humanHandoffRequested ? 'high' : 'default',
          Tags: 'loudspeaker,military_medal',
          'Content-Type': 'text/plain; charset=utf-8',
        },
        body: alertText,
      });
      if (ntfyResp.ok) {
        deliveryChannels.push('ntfy');
      } else {
        deliveryErrors.push(`ntfy: HTTP ${ntfyResp.status}`);
      }
    } catch (err) {
      deliveryErrors.push(`ntfy: ${err.message}`);
      console.warn('[CoachNotify] ntfy push failed:', err.message);
    }
  }

  // 3. Optional Telegram Bot notification
  const tgToken = String(process.env.COACH_TELEGRAM_BOT_TOKEN || '').trim();
  const tgChatId = String(process.env.COACH_TELEGRAM_CHAT_ID || '').trim();
  if (tgToken && tgChatId) {
    try {
      const tgResp = await fetch(`https://api.telegram.org/bot${encodeURIComponent(tgToken)}/sendMessage`, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: alertText,
        }),
      });
      if (tgResp.ok) {
        deliveryChannels.push('telegram');
      } else {
        deliveryErrors.push(`telegram: HTTP ${tgResp.status}`);
      }
    } catch (err) {
      deliveryErrors.push(`telegram: ${err.message}`);
      console.warn('[CoachNotify] Telegram alert failed:', err.message);
    }
  }

  // 4. Optional Generic Webhook URL (Zapier / n8n / Make / Google Apps Script / Slack / Discord)
  const webhookUrl = String(settings.coachWebhookUrl || process.env.COACH_WEBHOOK_URL || '').trim();
  if (isSafeWebhookUrl(webhookUrl)) {
    try {
      const hookResp = await fetch(webhookUrl, {
        method: 'POST',
        signal: AbortSignal.timeout(6000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: isTest ? 'coach_notification_test' : 'new_enquiry',
          text: alertText,
          content: alertText,
          academyName,
          enquiry: {
            id: enquiry._id || enquiry.id || null,
            studentName: enquiry.studentName,
            phone: enquiry.phone,
            course: enquiry.course,
            areaOrTown: enquiry.areaOrTown || '',
            source: enquiry.source || 'Website Form',
            preferredLanguage: enquiry.preferredLanguage || 'English',
            humanHandoffRequested: Boolean(enquiry.humanHandoffRequested),
            message: enquiry.message || '',
            createdAt: enquiry.createdAt || new Date().toISOString(),
          },
        }),
      });
      if (hookResp.ok) {
        deliveryChannels.push('webhook');
      } else {
        deliveryErrors.push(`webhook: HTTP ${hookResp.status}`);
      }
    } catch (err) {
      deliveryErrors.push(`webhook: ${err.message}`);
      console.warn('[CoachNotify] Webhook alert failed:', err.message);
    }
  }

  const saved = await store.createCoachNotification({
    type: isTest ? 'test' : 'enquiry',
    enquiryId: enquiry._id || null,
    studentName: enquiry.studentName,
    phone: enquiry.phone,
    course: enquiry.course,
    areaOrTown: enquiry.areaOrTown || '',
    preferredLanguage: enquiry.preferredLanguage || 'English',
    source: enquiry.source || 'Website Form',
    message: enquiry.message || '',
    humanHandoffRequested: Boolean(enquiry.humanHandoffRequested),
    deliveryChannels,
    read: false,
  });

  return {
    notification: saved,
    deliveryChannels,
    deliveryErrors,
  };
}
