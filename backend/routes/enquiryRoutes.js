import { Router } from 'express';
import {
  deleteAdminEnquiry,
  getAdminEnquiries,
  getAdminEnquiryDetail,
  submitPublicEnquiry,
  updateAdminEnquiry,
} from '../controllers/enquiryController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/public', submitPublicEnquiry);
router.get('/admin', requireAdmin, getAdminEnquiries);
router.get('/admin/:id', requireAdmin, getAdminEnquiryDetail);
router.patch('/admin/:id', requireAdmin, updateAdminEnquiry);
router.delete('/admin/:id', requireAdmin, deleteAdminEnquiry);

export default router;
