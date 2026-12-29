import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'That file is larger than the 10 MB limit.'
      : 'The upload could not be processed. Please try again.';
    response.status(400).json({ error: { code: error.code, message } });
    return;
  }
  if (error instanceof ZodError) {
    response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.issues[0]?.message ?? 'Check the submitted fields.' } });
    return;
  }
  if (error instanceof mongoose.Error.ValidationError) {
    response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Some submitted document details are invalid.' } });
    return;
  }
  if (error instanceof mongoose.Error.CastError) {
    response.status(400).json({ error: { code: 'INVALID_ID', message: 'The requested record ID is invalid.' } });
    return;
  }
  if (error instanceof mongoose.Error) {
    console.error('Database error:', error.message);
    response.status(503).json({ error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is temporarily unavailable. Please try again.' } });
    return;
  }
  if (error instanceof ApiError) {
    response.status(error.statusCode).json({ error: { code: error.code ?? 'REQUEST_FAILED', message: error.message } });
    return;
  }
  console.error('Unhandled request error:', error);
  response.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
};
