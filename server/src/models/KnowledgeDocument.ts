import { Schema, model } from 'mongoose';

const documentSchema = new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 180 },
  extension: { type: String, required: true, enum: ['pdf', 'txt', 'md'] },
  contentType: { type: String, required: true },
  size: { type: Number, required: true, min: 1 },
  extractedText: { type: String, required: true, select: false },
  pageCount: { type: Number, default: null },
  wordCount: { type: Number, required: true },
}, { timestamps: true });

documentSchema.index({ owner: 1, createdAt: -1 });
documentSchema.index({ owner: 1, name: 'text' });

export const KnowledgeDocument = model('KnowledgeDocument', documentSchema);
