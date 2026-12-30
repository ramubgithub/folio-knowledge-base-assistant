import express from 'express';

process.env.VERCEL ??= '1';
process.env.NODE_ENV ??= 'production';

const { app } = await import('../server/src/app.js');

const handler = express();
handler.use(app);

export default handler;
