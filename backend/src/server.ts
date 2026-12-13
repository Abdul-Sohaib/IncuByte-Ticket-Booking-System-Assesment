import { createApp } from './app';
import { connectDatabase } from './config/database';
import { getEnv } from './config/env';
import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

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
