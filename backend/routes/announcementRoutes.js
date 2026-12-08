import { Router } from 'express';
import {
  createAdminAnnouncement,
  deleteAdminAnnouncement,
  getAdminAnnouncements,
  getPublicAnnouncements,
  updateAdminAnnouncement,
} from '../controllers/announcementController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', getPublicAnnouncements);
router.get('/admin', requireAdmin, getAdminAnnouncements);
router.post('/admin', requireAdmin, createAdminAnnouncement);
router.patch('/admin/:id', requireAdmin, updateAdminAnnouncement);
router.delete('/admin/:id', requireAdmin, deleteAdminAnnouncement);

export default router;
