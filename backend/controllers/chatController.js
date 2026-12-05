import crypto from 'node:crypto';
import { store } from '../config/store.js';
import { handleChatMessage } from '../services/ai/assistantService.js';
import { isValidLanguage } from '../utils/sanitize.js';

export async function postWebChatMessage(req, res) {
  try {
    const body = req.body || {};
    const sessionId =
      typeof body.sessionId === 'string' && body.sessionId.trim()
        ? body.sessionId.trim().slice(0, 100)
        : crypto.randomUUID();
    const preferredLanguage = isValidLanguage(body.preferredLanguage)
      ? body.preferredLanguage
      : undefined;

    const result = await handleChatMessage({
      sessionId,
      messageText: body.message || '',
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
    console.error('[Chat] Error:', err);
    return res.status(400).json({ error: err.message || 'Chat request failed.' });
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
