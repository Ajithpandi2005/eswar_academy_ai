import { Router } from 'express';
import {
  addExternalVideo,
  completeVideoUpload,
  deleteAdminVideo,
  getAdminVideos,
  getPublicVideos,
  initVideoUpload,
  streamUploadedVideo,
  uploadVideoChunk,
} from '../controllers/videoController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

router.get('/', getPublicVideos);
router.head('/:id/stream', streamUploadedVideo);
router.get('/:id/stream', streamUploadedVideo);

router.get('/admin', requireAdmin, getAdminVideos);
router.post('/admin/link', requireAdmin, addExternalVideo);
router.post('/admin/upload/init', requireAdmin, initVideoUpload);
router.post('/admin/upload/:id/chunk', requireAdmin, uploadVideoChunk);
router.post('/admin/upload/:id/complete', requireAdmin, completeVideoUpload);
router.delete('/admin/:id', requireAdmin, deleteAdminVideo);

export default router;
