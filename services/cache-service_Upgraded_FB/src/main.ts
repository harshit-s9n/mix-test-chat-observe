import express from 'express';
import { register } from './featureBus.module';

const app = express();
const PORT = parseInt(process.env.PORT || '3102', 10);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cache-service' });
});

async function main(): Promise<void> {
  // Wire Feature Bus events
  await register();

  app.listen(PORT, () => {
    console.log(`[cache-service] listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('[cache-service] Fatal error:', err);
  process.exit(1);
});
