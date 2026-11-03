import { Router } from 'express';
import { adminController } from './controller.js';
import { authenticate, requireRole } from '../../middleware/auth.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.ADMIN, Role.MODERATOR));

router.get('/reports', adminController.getReportQueue);
router.post('/reports/:id/resolve', adminController.resolveReport);
router.get('/users', adminController.listUsers);
router.post('/users/:id/ban', adminController.banUser);
router.post('/users/:id/unban', adminController.unbanUser);
router.get('/stats', adminController.getPlatformStats);
router.get('/imports', adminController.getImportRuns);

export default router;

