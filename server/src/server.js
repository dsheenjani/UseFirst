import app from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

let server;

try {
  await connectDatabase();
  server = app.listen(env.PORT, () => {
    process.stdout.write(`UseFirst API listening on port ${env.PORT}\n`);
  });
} catch (error) {
  process.stderr.write('Unable to connect to MongoDB. Check MONGODB_URI and network access.\n');
  process.exitCode = 1;
}

async function shutdown() {
  if (!server) return;
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
