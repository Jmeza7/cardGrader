import { buildApp } from './app.ts';
import { DB_PATH, PORT } from './config.ts';
import { openDb } from './db.ts';

const db = openDb(DB_PATH);
const app = buildApp(db, { logger: { level: 'warn' } });
app.addHook('onClose', () => db.close());

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

// The app has no accounts, so it only listens on this computer.
await app.listen({ port: PORT, host: '127.0.0.1' });
console.log(`API ready on http://127.0.0.1:${PORT}`);
