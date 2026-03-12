import express from 'express';
import { register } from './featureBus.module';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'uptime-monitoring-service' });
});

async function main(): Promise<void> {
  await register();

  app.listen(PORT, () => {
    console.log(`[uptime-monitoring-service] listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('[uptime-monitoring-service] Fatal error:', err);
  process.exit(1);
});
