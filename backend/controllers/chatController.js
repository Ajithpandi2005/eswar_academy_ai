import crypto from 'node:crypto';
import { store } from '../config/store.js';
import { handleChatMessage } from '../services/ai/assistantService.js';
import {
  checkAndConsumeChatRateLimits,
  getClientIp,
} from '../services/rateLimitService.js';
import { isValidLanguage } from '../utils/sanitize.js';

export const CHAT_MAX_MESSAGE_LENGTH = 500;

export async function postWebChatMessage(req, res) {
  try {
    const body = req.body || {};
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage) {
      return res.status(400).json({ error: 'Message text is required.' });
    }
    if (rawMessage.length > CHAT_MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        code: 'MESSAGE_TOO_LONG',
        error: `Please keep your message within ${CHAT_MAX_MESSAGE_LENGTH} characters.`,
      });
    }

    const sessionId =
      typeof body.sessionId === 'string' && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 100)
        : crypto.randomUUID();
    const preferredLanguage = isValidLanguage(body.preferredLanguage)
      ? body.preferredLanguage
      : undefined;

    const rateResult = await checkAndConsumeChatRateLimits({
      firestore: store.firestore,
      clientIp: getClientIp(req),
      sessionId,
    });
    if (!rateResult.allowed) {
      const retryAfterSeconds = Math.max(1, Number(rateResult.retryAfterSeconds) || 60);
      res.set('Retry-After', String(retryAfterSeconds));
      console.warn('[RateLimit:Chat] Message blocked', {
        ipHashPrefix: rateResult.ipHashPrefix,
        exceededKeyTypes: rateResult.exceededKeyTypes,
        retryAfterSeconds,
      });
      return res.status(429).json({
        code: 'RATE_LIMITED',
        retryAfterSeconds,
        error: 'Too many messages sent. Please wait a few minutes and try again.',
      });
    }

    const result = await handleChatMessage({
      sessionId,
      messageText: rawMessage,
      channel: 'web',
      preferredLanguage,
    });

    return res.json({
      sessionId,
      reply: result.reply,
      chatbotEnabled: result.chatbotEnabled,
      enquirySaved: result.enquirySaved,
      humanHandoffRequested: result.conversation?.humanHandoffRequested || false,
      messages: result.conversation?.messages || [],
    });
  } catch (err) {
    console.error('[Chat] Error:', {
      message: err?.message,
      code: err?.code,
    });
    if (err?.statusCode === 400) {
      return res.status(400).json({ error: 'Invalid chat message request.' });
    }
    return res.status(500).json({ error: 'Unable to process your message right now. Please try again.' });
  }
}

export async function getConversationHistory(req, res) {
  try {
    const convo = await store.getConversation(req.params.sessionId);
    if (!convo) {
      return res.json({ messages: [], humanHandoffRequested: false });
    }
    return res.json({
      sessionId: convo.sessionId,
      messages: convo.messages || [],
      humanHandoffRequested: Boolean(convo.humanHandoffRequested),
    });
  } catch (err) {
    console.error('[Chat] History error:', err);
    return res.status(500).json({ error: 'Failed to load conversation history.' });
  }
}
