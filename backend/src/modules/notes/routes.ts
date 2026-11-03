import { Router } from 'express';
import { notesController } from './controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/', notesController.listNotes);
router.post('/', notesController.createNote);
router.get('/:id', notesController.getNote);
router.patch('/:id', notesController.updateNote);
router.delete('/:id', notesController.deleteNote);

export default router;

