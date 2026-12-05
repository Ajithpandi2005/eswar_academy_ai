import { Router } from 'express';
import { getConversationHistory, postWebChatMessage } from '../controllers/chatController.js';

const router = Router();

router.post('/message', postWebChatMessage);
router.get('/history/:sessionId', getConversationHistory);

export default router;
