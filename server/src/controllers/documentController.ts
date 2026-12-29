import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { KnowledgeDocument } from '../models/KnowledgeDocument.js';
import { Conversation } from '../models/Conversation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { extractDocumentText, fileExtension, isSupportedUpload, MAX_UPLOAD_BYTES } from '../services/documentService.js';

export const documentRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!isSupportedUpload(file.originalname, file.mimetype)) {
      callback(new ApiError(415, 'Upload a PDF, TXT, or Markdown file.', 'UNSUPPORTED_FILE_TYPE'));
      return;
    }
    callback(null, true);
  },
});

const safeFilename = (filename: string) => path.basename(filename).replace(/[\u0000-\u001f]/g, '').slice(0, 180) || 'Untitled document';
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

documentRouter.get('/', asyncHandler(async (request, response) => {
  const query = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 100) : '';
  const filter = {
    owner: request.userId,
    ...(query ? { name: { $regex: escapeRegExp(query), $options: 'i' } } : {}),
  };
  const documents = await KnowledgeDocument.find(filter)
    .select('-extractedText')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  response.json({ documents });
}));

documentRouter.post('/', upload.single('file'), asyncHandler(async (request, response) => {
  if (!request.file) throw new ApiError(400, 'Choose a file to upload.', 'FILE_REQUIRED');
  const extension = fileExtension(request.file.originalname);
  let extracted;
  try {
    extracted = await extractDocumentText(request.file.buffer, extension);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(422, 'This file could not be decoded as text. Save it as UTF-8 and try again.', 'TEXT_DECODE_FAILED');
  }

  const document = await KnowledgeDocument.create({
    owner: request.userId,
    name: safeFilename(request.file.originalname),
    extension,
    contentType: request.file.mimetype,
    size: request.file.size,
    extractedText: extracted.text,
    pageCount: extracted.pageCount,
    wordCount: extracted.wordCount,
  });
  response.status(201).json({ document: { ...document.toObject(), extractedText: undefined } });
}));

documentRouter.get('/:documentId', asyncHandler(async (request, response) => {
  z.string().regex(/^[a-f\d]{24}$/i, 'That document was not found.').parse(request.params.documentId);
  const document = await KnowledgeDocument.findOne({ _id: request.params.documentId, owner: request.userId }).select('+extractedText');
  if (!document) throw new ApiError(404, 'That document was not found.', 'DOCUMENT_NOT_FOUND');
  response.json({ document });
}));

documentRouter.delete('/:documentId', asyncHandler(async (request, response) => {
  z.string().regex(/^[a-f\d]{24}$/i, 'That document was not found.').parse(request.params.documentId);
  const document = await KnowledgeDocument.findOneAndDelete({ _id: request.params.documentId, owner: request.userId });
  if (!document) throw new ApiError(404, 'That document was not found.', 'DOCUMENT_NOT_FOUND');
  await Conversation.deleteMany({ document: document._id, owner: request.userId });
  response.status(204).end();
}));

export const askRouter = Router();
const askSchema = z.object({
  documentId: z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid document.'),
  question: z.string().trim().min(3, 'Ask a question with at least 3 characters.').max(2000, 'Question must be 2,000 characters or fewer.'),
});

askRouter.post('/', asyncHandler(async (request, response) => {
  const input = askSchema.parse(request.body);
  const document = await KnowledgeDocument.findOne({ _id: input.documentId, owner: request.userId }).select('+extractedText');
  if (!document) throw new ApiError(404, 'That document was not found.', 'DOCUMENT_NOT_FOUND');
  const { answerFromDocument } = await import('../services/answerService.js');
  const result = await answerFromDocument(input.question, document.extractedText);
  const conversation = await Conversation.create({
    owner: request.userId,
    document: document._id,
    question: input.question,
    answer: result.answer,
    provider: result.provider,
  });
  response.status(201).json({ conversation: { ...conversation.toObject(), document: { id: document.id, name: document.name } } });
}));
