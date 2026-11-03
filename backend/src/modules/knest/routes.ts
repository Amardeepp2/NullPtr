import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { knestController } from './controller.js';
import { authenticate, optionalAuth } from '../../middleware/auth.js';

const router = Router();

// Configure local temp upload storage for Multer
const tempUploadsDir = path.resolve(process.cwd(), 'tmp');
if (!fs.existsSync(tempUploadsDir)) {
  fs.mkdirSync(tempUploadsDir, { recursive: true });
}

const upload = multer({
  dest: tempUploadsDir,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
});

// ─── 1. Static Routes (Explicit Order First - Fixes defect #1) ───
router.get('/top-contributors', knestController.getTopContributors);
router.get('/recommended', authenticate, knestController.getRecommended);
router.get('/my-uploads', authenticate, knestController.getMyUploads);
router.get('/tags', knestController.listTags);

// ─── 2. Search & Upload ───
router.get('/resources', optionalAuth, knestController.listResources);
router.post('/upload', authenticate, upload.single('file'), knestController.uploadResource);

// ─── 3. Actions on specific resource ID ───
router.get('/download/:id', optionalAuth, knestController.downloadResource);
router.post('/resources/:id/vote', authenticate, knestController.voteResource);
router.post('/resources/:id/report', authenticate, knestController.reportResource);
router.get('/resources/:id', optionalAuth, knestController.getResource);
router.delete('/resources/:id', authenticate, knestController.deleteResource);

export default router;

