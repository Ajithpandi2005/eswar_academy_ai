import crypto from 'node:crypto';
import express, { Router } from 'express';
import { store } from '../config/store.js';
import { requireAdmin } from '../middleware/auth.js';
import { handleChatMessage } from '../services/ai/assistantService.js';
import { isWhatsAppConfigured, sendWhatsAppTextMessage } from '../services/whatsapp/cloudApiService.js';

const router = Router();
let warnedMissingProdSecret = false;

export function warnIfWhatsAppSecretMissing({ reset = false } = {}) {
  if (reset) warnedMissingProdSecret = false;
  if (
    process.env.VERCEL &&
    !String(process.env.WHATSAPP_APP_SECRET || '').trim() &&
    !warnedMissingProdSecret
  ) {
    warnedMissingProdSecret = true;
    console.error(
      '[WhatsApp Webhook] SECURITY WARNING: WHATSAPP_APP_SECRET is not set in production (VERCEL). POST /api/whatsapp/webhook will reject requests with 503 until configured.'
    );
  }
}

const whatsappWebhookJsonParser = express.json({
  limit: '2mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  },
});

function parseWebhookJson(req, res, next) {
  whatsappWebhookJsonParser(req, res, (err) => {
    if (err) {
      if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid webhook JSON payload.' });
      }
      if (err.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Webhook payload too large.' });
      }
      return next(err);
    }
    return next();
  });
}

export function verifyMetaWebhookSignature(req, res, next) {
  const appSecret = String(process.env.WHATSAPP_APP_SECRET || '').trim();

  if (!appSecret) {
    if (process.env.VERCEL) {
      warnIfWhatsAppSecretMissing();
      return res.status(503).json({
        error: 'WhatsApp webhook signature secret is not configured in production.',
      });
    }
    console.warn(
      '[WhatsApp Webhook] WARNING: WHATSAPP_APP_SECRET is unset in local development — accepting unsigned webhook request.'
    );
    return next();
  }

  const signatureHeader = String(req.get('x-hub-signature-256') || '').trim();
  if (!signatureHeader || !signatureHeader.startsWith('sha256=') || !Buffer.isBuffer(req.rawBody)) {
    return res.status(401).json({ error: 'Missing or invalid webhook signature.' });
  }

  const expectedSignature =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(req.rawBody).digest('hex');

  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');

  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  return next();
}

// Admin status check for Meta WhatsApp Cloud API readiness
router.get('/status', requireAdmin, (_req, res) => {
  return res.json({
    configured: isWhatsAppConfigured(),
    hasVerifyToken: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
    hasAccessToken: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
    hasPhoneNumberId: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID),
    hasAppSecret: Boolean(process.env.WHATSAPP_APP_SECRET),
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

// Meta Incoming Message Webhook with X-Hub-Signature-256 verification and deduplication
router.post('/webhook', parseWebhookJson, verifyMetaWebhookSignature, async (req, res) => {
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

          if (!result.suppressReply && result.reply) {
            await sendWhatsAppTextMessage(msg.from, result.reply);
          }
        }
      }
    }
    return res.sendStatus(200);
  } catch (err) {
    console.error('[WhatsApp Webhook] Error:', {
      message: err?.message,
      code: err?.code,
    });
    return res.sendStatus(500);
  }
});

export default router;
