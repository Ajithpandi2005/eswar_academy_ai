import { Router } from 'express';
import {
  getAdminNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  sendTestCoachNotification,
} from '../controllers/notificationController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/admin', requireAdmin, getAdminNotifications);
router.post('/admin/read-all', requireAdmin, markAllNotificationsRead);
router.post('/admin/test', requireAdmin, sendTestCoachNotification);
router.patch('/admin/:id/read', requireAdmin, markNotificationRead);

export default router;
