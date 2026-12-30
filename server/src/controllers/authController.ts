import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { authenticateUser, createToken, publicUser, registerUser } from '../services/authService.js';

export const authRouter = Router();
const createRateLimiter = rateLimit as unknown as (options: {
  windowMs: number;
  limit: number;
  standardHeaders: 'draft-7';
  legacyHeaders: false;
  message: { error: { code: string; message: string } };
}) => RequestHandler;
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMITED', message: 'Too many sign in attempts. Please wait a few minutes and try again.' } } });

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});
const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

authRouter.post('/signup', authLimiter, asyncHandler(async (request, response) => {
  const input = signupSchema.parse(request.body);
  const session = await registerUser(input.name, input.email, input.password);
  response.status(201).json(session);
}));

authRouter.post('/login', authLimiter, asyncHandler(async (request, response) => {
  const input = loginSchema.parse(request.body);
  response.json(await authenticateUser(input.email, input.password));
}));

authRouter.get('/me', requireAuth, asyncHandler(async (request, response) => {
  const user = await User.findById(request.userId);
  if (!user) throw new ApiError(401, 'Your account could not be found. Please sign in again.', 'USER_NOT_FOUND');
  response.json({ user: publicUser(user) });
}));

authRouter.post('/refresh', requireAuth, asyncHandler(async (request, response) => {
  const user = await User.findById(request.userId);
  if (!user) throw new ApiError(401, 'Your account could not be found. Please sign in again.', 'USER_NOT_FOUND');
  response.json({ token: createToken(user), user: publicUser(user) });
}));
