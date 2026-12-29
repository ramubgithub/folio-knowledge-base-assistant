import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export type AnswerProvider = 'openai' | 'local';
export interface GeneratedAnswer { answer: string; provider: AnswerProvider }

const stopWords = new Set(['about', 'after', 'again', 'also', 'and', 'are', 'can', 'could', 'does', 'for', 'from', 'have', 'how', 'into', 'is', 'its', 'not', 'of', 'on', 'our', 'that', 'the', 'their', 'this', 'what', 'when', 'where', 'which', 'who', 'will', 'with', 'would', 'you', 'your']);

function localAnswer(question: string, documentText: string) {
  const terms = [...new Set((question.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).filter((term) => !stopWords.has(term)))];
  const passages = documentText
    .split(/\n\s*\n|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((text) => text.trim())
    .filter((text) => text.length >= 20);

  const ranked = passages.map((text, index) => {
    const normalized = text.toLowerCase();
    const score = terms.reduce((total, term) => total + (normalized.includes(term) ? 1 + Math.min(2, (normalized.match(new RegExp(`\\b${term}\\b`, 'g')) ?? []).length - 1) : 0), 0);
    return { text, score, index };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 3);

  if (!ranked.length) return 'I could not find a clear answer in this document. Try asking with a phrase or keyword that appears in the file.';
  const answer = ranked.map((item) => item.text).join('\n\n');
  return answer.length > 1800 ? `${answer.slice(0, 1797).trimEnd()}...` : answer;
}

export async function answerFromDocument(question: string, documentText: string): Promise<GeneratedAnswer> {
  if (!env.OPENAI_API_KEY) return { answer: localAnswer(question, documentText), provider: 'local' };

  const context = documentText.slice(0, 16000);
  let response: Response;
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'Answer only from the supplied document. If it does not contain the answer, say so clearly. Keep the answer concise and quote no more than needed.' },
          { role: 'user', content: `Document:\n${context}\n\nQuestion: ${question}` },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ApiError(502, 'The AI service did not respond. Please try again in a moment.', 'AI_UNAVAILABLE');
  }

  if (!response.ok) {
    throw new ApiError(502, 'The AI service could not answer right now. Check the API key and try again.', 'AI_REQUEST_FAILED');
  }
  let payload: { choices?: Array<{ message?: { content?: string | null } }> };
  try {
    payload = await response.json() as { choices?: Array<{ message?: { content?: string | null } }> };
  } catch {
    throw new ApiError(502, 'The AI service returned an unreadable response. Please try again.', 'AI_INVALID_RESPONSE');
  }
  const answer = payload.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new ApiError(502, 'The AI service returned an empty answer. Please try again.', 'AI_EMPTY_RESPONSE');
  return { answer, provider: 'openai' };
}
