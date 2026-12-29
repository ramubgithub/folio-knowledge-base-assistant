import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import type { RequestHandler } from 'express';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const requireAuth: RequestHandler = (request, _response, next) => {
  const authorization = request.header('authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  if (!token) return next(new ApiError(401, 'Please sign in to continue.', 'AUTH_REQUIRED'));

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    if (typeof payload.sub !== 'string' || !Types.ObjectId.isValid(payload.sub)) {
      return next(new ApiError(401, 'Your session is invalid. Please sign in again.', 'INVALID_TOKEN'));
    }
    request.userId = new Types.ObjectId(payload.sub);
    next();
  } catch {
    next(new ApiError(401, 'Your session has expired. Please sign in again.', 'TOKEN_EXPIRED'));
  }
};
