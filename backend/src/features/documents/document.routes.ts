import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import * as documentController from './document.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { askQuestionSchema } from './document.schema';

const upload = multer({
  dest: path.join(__dirname, '../../../uploads/'),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

export const documentRouter = Router();

documentRouter.use(authenticate);

documentRouter.post(
  '/upload',
  authorize('owner', 'admin'),
  upload.single('file'),
  documentController.uploadDocument
);
documentRouter.get('/', documentController.getDocuments);
documentRouter.delete('/:id', authorize('owner', 'admin'), documentController.deleteDocument);

documentRouter.post('/ask', validate(askQuestionSchema), documentController.askQuestion);
