import mongoose from 'mongoose';
import { env } from './env.js';

let connection: Promise<void> | undefined;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) return;

  mongoose.set('strictQuery', true);
  connection ??= mongoose.connect(env.MONGODB_URI)
    .then(() => { console.info('Connected to MongoDB'); })
    .catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
  await connection;
}
