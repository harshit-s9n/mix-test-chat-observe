import express from 'express';
import { register } from './featureBus.module';

const app = express();
const PORT = parseInt(process.env.PORT || '3103', 10);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'chat-messaging-service' });
});

async function main(): Promise<void> {
  // Wire Feature Bus events
  await register();

  app.listen(PORT, () => {
    console.log(`[chat-messaging-service] listening on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('[chat-messaging-service] Fatal error:', err);
  process.exit(1);
});
