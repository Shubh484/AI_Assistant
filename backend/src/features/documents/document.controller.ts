import { Request, Response, NextFunction } from 'express';
import * as documentService from './document.service';
import { AskQuestionInput } from './document.schema';
import { ApiError } from '../../middleware/errorHandler';

export async function uploadDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No PDF file uploaded');
    }
    
    if (req.file.mimetype !== 'application/pdf') {
      throw new ApiError(400, 'Only PDF files are supported');
    }

    const doc = await documentService.uploadDocument(
      req.user!.organizationId,
      req.user!.userId,
      req.file
    );

    res.status(202).json({
      success: true,
      message: 'Document uploaded and processing started',
      data: { document: doc },
    });
  } catch (error) {
    next(error);
  }
}

export async function getDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const docs = await documentService.getDocuments(req.user!.organizationId);
    res.json({ success: true, data: { documents: docs } });
  } catch (error) {
    next(error);
  }
}

export async function deleteDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await documentService.deleteDocument(req.user!.organizationId, req.params.id as string);
    res.json({ success: true, message: 'Document deleted' });
  } catch (error) {
    next(error);
  }
}

export async function askQuestion(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { question } = req.body as AskQuestionInput;
    const result = await documentService.askQuestion(req.user!.organizationId, question);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
