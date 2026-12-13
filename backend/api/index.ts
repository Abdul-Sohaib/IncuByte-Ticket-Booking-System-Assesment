import 'dotenv/config';
import type { Request, Response } from 'express';
import { createApp } from '../src/app';
import { connectDatabase } from '../src/config/database';
import { getEnv } from '../src/config/env';

const app = createApp();

export default async function handler(req: Request, res: Response): Promise<void> {
  const env = getEnv();
  await connectDatabase(env.DATABASE_URL);
  app(req, res);
}
