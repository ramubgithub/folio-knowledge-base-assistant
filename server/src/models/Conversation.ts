import { Schema, model } from 'mongoose';

const conversationSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  document: { type: Schema.Types.ObjectId, ref: 'KnowledgeDocument', required: true, index: true },
  question: { type: String, required: true, trim: true, maxlength: 2000 },
  answer: { type: String, required: true },
  provider: { type: String, required: true, enum: ['openai', 'local'] },
}, { timestamps: true });

conversationSchema.index({ owner: 1, createdAt: -1 });
conversationSchema.index({ owner: 1, question: 'text', answer: 'text' });

export const Conversation = model('Conversation', conversationSchema);
