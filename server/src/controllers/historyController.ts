import { Router } from 'express';
import { Conversation } from '../models/Conversation.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';

export const historyRouter = Router();

historyRouter.get('/', asyncHandler(async (request, response) => {
  const query = typeof request.query.q === 'string' ? request.query.q.trim().slice(0, 100) : '';
  const documentId = typeof request.query.documentId === 'string' ? request.query.documentId : '';
  if (documentId && !/^[a-f\d]{24}$/i.test(documentId)) throw new ApiError(400, 'Choose a valid document filter.', 'INVALID_DOCUMENT_ID');
  const filter = {
    owner: request.userId,
    ...(documentId ? { document: documentId } : {}),
    ...(query ? { $or: [
      { question: { $regex: escapeRegExp(query), $options: 'i' } },
      { answer: { $regex: escapeRegExp(query), $options: 'i' } },
    ] } : {}),
  };
  const conversations = await Conversation.find(filter)
    .populate('document', 'name extension')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  response.json({ conversations });
}));

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
