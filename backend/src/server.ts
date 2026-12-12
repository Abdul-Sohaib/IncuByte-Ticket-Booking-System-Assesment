import { createApp } from './app';
import { connectDatabase } from './config/database';
import { getEnv } from './config/env';

async function startServer(): Promise<void> {
  const env = getEnv();
  await connectDatabase(env.DATABASE_URL);
  console.log('Connected to MongoDB');

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
