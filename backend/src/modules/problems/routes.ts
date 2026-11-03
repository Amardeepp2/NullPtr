import { Router } from 'express';
import { problemsController } from './controller.js';
import { authenticate, optionalAuth } from '../../middleware/auth.js';
import { codeRunLimiter, submitLimiter } from '../../middleware/rateLimiter.js';

const router = Router();

router.get('/', optionalAuth, problemsController.listProblems);
router.get('/:slug', optionalAuth, problemsController.getProblem);
router.post('/:id/run', optionalAuth, codeRunLimiter, problemsController.runCode);
router.post('/:id/submit', authenticate, submitLimiter, problemsController.submitCode);
router.get('/:id/submissions', authenticate, problemsController.getUserSubmissions);
router.get('/submission/:id', authenticate, problemsController.getSubmission);

export default router;

