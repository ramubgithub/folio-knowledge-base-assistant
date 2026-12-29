import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { HydratedDocument } from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

type UserDocument = HydratedDocument<import('../models/User.js').UserRecord>;

export function publicUser(user: UserDocument) {
  return { id: user.id, name: user.name, email: user.email };
}

export function createToken(user: UserDocument) {
  return jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

export async function registerUser(name: string, email: string, password: string) {
  const existingUser = await User.exists({ email: email.toLowerCase() });
  if (existingUser) throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
  const passwordHash = await bcrypt.hash(password, 12);
  let user;
  try {
    user = await User.create({ name, email: email.toLowerCase(), passwordHash });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_IN_USE');
    }
    throw error;
  }
  return { user: publicUser(user), token: createToken(user) };
}

export async function authenticateUser(email: string, password: string) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !valid) throw new ApiError(401, 'Email or password is incorrect.', 'INVALID_CREDENTIALS');
  return { user: publicUser(user), token: createToken(user) };
}
