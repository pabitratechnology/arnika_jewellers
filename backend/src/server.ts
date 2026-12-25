import { createApp } from './app';
import { env } from './config/env';
import { runMigrations } from './database/migrate';
import { seedDatabase } from './database/seed';

async function bootstrap() {
  runMigrations();
  await seedDatabase();

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`Arnika Fine Jewellery API running at http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
