import { Router } from 'express';
import {
  checkSessionStatus,
  loginAdmin,
  resetAdminPassword,
  verifySession,
} from '../controllers/authController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/login', loginAdmin);
router.post('/reset-password', resetAdminPassword);
router.get('/session', checkSessionStatus);
router.get('/me', requireAdmin, verifySession);

export default router;
