import cors from 'cors';
import express from 'express';
import { prisma } from './lib/prisma';

export const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: 'ok', database: 'up' });
});
