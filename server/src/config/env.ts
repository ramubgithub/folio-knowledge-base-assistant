import 'dotenv/config';
import { z } from 'zod';

const localJwtSecret = 'local-development-secret-change-before-deploying';
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/knowledge_base_assistant'),
  JWT_SECRET: z.string().min(24).default(localJwtSecret),
  JWT_EXPIRES_IN: z.string().default('7d'),
  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
}).superRefine((value, context) => {
  if (value.NODE_ENV === 'production' && value.JWT_SECRET === localJwtSecret) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_SECRET'], message: 'Set a private JWT_SECRET before starting in production.' });
  }
  if (value.NODE_ENV === 'production' && /^(mongodb:\/\/)?(127\.0\.0\.1|localhost)(:|\/)/i.test(value.MONGODB_URI)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['MONGODB_URI'], message: 'Set a reachable MongoDB URI before starting in production.' });
  }
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
