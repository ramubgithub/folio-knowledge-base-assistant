import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import mongoose from 'mongoose';

try {
  await connectDatabase();
  const server = app.listen(env.PORT, '0.0.0.0', () => console.info(`Folio listening on http://localhost:${env.PORT}`));
  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${env.PORT} is already in use. Stop the existing server or set PORT to a free port in server/.env.`);
    } else {
      console.error('Could not start the API listener:', error.message);
    }
    void mongoose.disconnect().catch(() => undefined).finally(() => process.exit(1));
  });

  const shutdown = (signal: string) => {
    console.info(`${signal} received; closing server`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
} catch (error) {
  console.error('Could not start API:', error);
  process.exit(1);
}
