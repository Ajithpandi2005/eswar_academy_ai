import { Router } from 'express';
import { getPublicSettings, updateAdminSettings } from '../controllers/settingsController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', getPublicSettings);
router.put('/admin', requireAdmin, updateAdminSettings);

export default router;
