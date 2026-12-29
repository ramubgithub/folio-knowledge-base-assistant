export interface User {
  id: string;
  name: string;
  email: string;
}

export interface KnowledgeDocument {
  id?: string;
  _id?: string;
  name: string;
  extension: 'pdf' | 'txt' | 'md';
  contentType: string;
  size: number;
  wordCount: number;
  pageCount: number | null;
  createdAt: string;
  extractedText?: string;
}

export interface PopulatedDocument {
  id?: string;
  _id?: string;
  name: string;
  extension?: string;
}

export interface Conversation {
  id?: string;
  _id?: string;
  document: PopulatedDocument | string;
  question: string;
  answer: string;
  provider: 'openai' | 'local';
  createdAt: string;
}

export interface DashboardData {
  stats: { documentCount: number; questionCount: number; wordsIndexed: number };
  recentDocuments: KnowledgeDocument[];
  recentQuestions: Conversation[];
}

export const entityId = (entity: { id?: string; _id?: string }) => entity.id ?? entity._id ?? '';
