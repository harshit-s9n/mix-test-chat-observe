import express from 'express';
import { register } from './featureBus.module';

const app = express();
const PORT = parseInt(process.env.PORT || '3101', 10);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'authentication-authorization' });
});

async function main(): Promise<void> {
  // Wire Feature Bus events
  await register();

  app.listen(PORT, () => {
    console.log(`[authentication-authorization] listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('[authentication-authorization] Fatal error:', err);
  process.exit(1);
});
