import { Router } from 'express';
import { store } from '../config/store.js';
import { requireAdmin } from '../middleware/auth.js';
import { handleChatMessage } from '../services/ai/assistantService.js';
import { isWhatsAppConfigured, sendWhatsAppTextMessage } from '../services/whatsapp/cloudApiService.js';

const router = Router();

// Admin status check for Meta WhatsApp Cloud API readiness
router.get('/status', requireAdmin, (_req, res) => {
  return res.json({
    configured: isWhatsAppConfigured(),
    hasVerifyToken: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
    hasAccessToken: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
    hasPhoneNumberId: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID),
  });
});

// Meta Webhook Verification
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === 'subscribe' && expectedToken && token === expectedToken) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// Meta Incoming Message Webhook with duplicate retry protection
router.post('/webhook', async (req, res) => {
  try {
    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const change of entry?.changes || []) {
        const messages = change?.value?.messages || [];
        for (const msg of messages) {
          if (msg.type !== 'text' || !msg.text?.body || !msg.from) continue;

          const alreadyProcessed = await store.markExternalMessageProcessed(msg.id);
          if (alreadyProcessed) continue;

          const result = await handleChatMessage({
            sessionId: `wa:${msg.from}`,
            messageText: msg.text.body,
            channel: 'whatsapp',
            externalMessageId: msg.id,
          });

          await sendWhatsAppTextMessage(msg.from, result.reply);
        }
      }
    }
    return res.sendStatus(200);
  } catch (err) {
    console.error('[WhatsApp Webhook] Error:', err);
    return res.sendStatus(500);
  }
});

export default router;
