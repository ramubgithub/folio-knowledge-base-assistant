import path from 'node:path';
import pdfParse from 'pdf-parse';
import { ApiError } from '../utils/ApiError.js';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const supported = new Set(['.pdf', '.txt', '.md', '.markdown']);

export function fileExtension(filename: string) {
  const extension = path.extname(filename).toLowerCase();
  if (!supported.has(extension)) throw new ApiError(415, 'Upload a PDF, TXT, or Markdown file.', 'UNSUPPORTED_FILE_TYPE');
  return extension === '.markdown' ? 'md' : extension.slice(1);
}

export async function extractDocumentText(buffer: Buffer, extension: string) {
  let text: string;
  let pageCount: number | null = null;

  if (extension === 'pdf') {
    try {
      const parsed = await pdfParse(buffer);
      text = parsed.text;
      pageCount = parsed.numpages;
    } catch {
      throw new ApiError(422, 'This PDF could not be read. Try a text based PDF or upload its text as Markdown.', 'PDF_PARSE_FAILED');
    }
  } else {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  }

  const cleaned = text.replace(/\u0000/g, '').replace(/[\t ]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!cleaned) throw new ApiError(422, 'No readable text was found in this file.', 'EMPTY_DOCUMENT');
  return { text: cleaned, pageCount, wordCount: cleaned.match(/\S+/g)?.length ?? 0 };
}

export function isSupportedUpload(filename: string, mimeType: string) {
  const extension = path.extname(filename).toLowerCase();
  const acceptedMimeTypes = new Set(['application/pdf', 'text/plain', 'text/markdown', 'application/octet-stream']);
  return supported.has(extension) && acceptedMimeTypes.has(mimeType.toLowerCase());
}
