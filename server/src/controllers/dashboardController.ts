import { Router } from 'express';
import { Conversation } from '../models/Conversation.js';
import { KnowledgeDocument } from '../models/KnowledgeDocument.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', asyncHandler(async (request, response) => {
  const owner = request.userId;
  const [documentCount, questionCount, recentDocuments, recentQuestions] = await Promise.all([
    KnowledgeDocument.countDocuments({ owner }),
    Conversation.countDocuments({ owner }),
    KnowledgeDocument.find({ owner }).select('-extractedText').sort({ createdAt: -1 }).limit(4).lean(),
    Conversation.find({ owner }).populate('document', 'name').sort({ createdAt: -1 }).limit(3).lean(),
  ]);
  const wordsIndexed = await KnowledgeDocument.aggregate([
    { $match: { owner } },
    { $group: { _id: null, total: { $sum: '$wordCount' } } },
  ]);
  response.json({
    stats: { documentCount, questionCount, wordsIndexed: wordsIndexed[0]?.total ?? 0 },
    recentDocuments,
    recentQuestions,
  });
}));
