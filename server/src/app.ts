import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { requireAuth } from './middleware/auth.js';
import { errorHandler } from './middleware/errorHandler.js';
import { authRouter } from './controllers/authController.js';
import { documentRouter, askRouter } from './controllers/documentController.js';
import { historyRouter } from './controllers/historyController.js';
import { dashboardRouter } from './controllers/dashboardController.js';
import { ApiError } from './utils/ApiError.js';

export const app = express();
app.disable('x-powered-by');
const helmetMiddleware = helmet as unknown as () => ReturnType<typeof express.json>;
app.use(helmetMiddleware());
app.use(cors({ origin: env.CLIENT_URL, credentials: false }));
app.use(express.json({ limit: '1mb' }));

if (process.env.VERCEL === '1') {
  app.use((_request, _response, next) => {
    void connectDatabase().then(() => next()).catch(next);
  });
}

const createRateLimiter = rateLimit as unknown as (options: {
  windowMs: number;
  limit: number;
  standardHeaders: 'draft-7';
  legacyHeaders: false;
  message: { error: { code: string; message: string } };
}) => ReturnType<typeof express.json>;
const askLimiter = createRateLimiter({ windowMs: 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'You have sent several questions. Please wait a moment before asking again.' } } });

app.get('/api/health', (_request, response) => response.json({ status: 'ok', service: 'knowledge-base-api' }));
app.use('/api/auth', authRouter);
app.use('/api/documents', requireAuth, documentRouter);
app.use('/api/ask', requireAuth, askLimiter, askRouter);
app.use('/api/history', requireAuth, historyRouter);
app.use('/api/dashboard', requireAuth, dashboardRouter);
app.use('/api', (_request, _response, next) => next(new ApiError(404, 'This API route does not exist.', 'ROUTE_NOT_FOUND')));

if (env.NODE_ENV === 'production') {
  const clientDist = fileURLToPath(new URL('../../public/', import.meta.url));
  app.use(express.static(clientDist));
  app.get('*', (_request, response, next) => {
    response.sendFile('index.html', { root: clientDist }, (error) => { if (error) next(error); });
  });
}

app.use((_request, _response, next) => next(new ApiError(404, 'This route does not exist.', 'ROUTE_NOT_FOUND')));
app.use(errorHandler);
