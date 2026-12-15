import express, { Router } from 'express';
import {
  deleteAdminEnquiry,
  getAdminEnquiries,
  getAdminEnquiryDetail,
  submitPublicEnquiry,
  updateAdminEnquiry,
} from '../controllers/enquiryController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
const publicEnquiryJsonParser = express.json({ limit: '10kb' });

function parsePublicEnquiryJson(req, res, next) {
  publicEnquiryJsonParser(req, res, (err) => {
    if (err) {
      if (err.type === 'entity.too.large') {
        return res.status(413).json({
          error: 'Enquiry payload is too large (maximum 10KB).',
        });
      }
      if (err.type === 'entity.parse.failed') {
        return res.status(400).json({
          error: 'Invalid JSON request payload.',
        });
      }
      return next(err);
    }
    return next();
  });
}

router.post('/public', parsePublicEnquiryJson, submitPublicEnquiry);
router.get('/admin', requireAdmin, getAdminEnquiries);
router.get('/admin/:id', requireAdmin, getAdminEnquiryDetail);
router.patch('/admin/:id', requireAdmin, updateAdminEnquiry);
router.delete('/admin/:id', requireAdmin, deleteAdminEnquiry);

export default router;
