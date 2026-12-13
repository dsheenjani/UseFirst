import { connectDatabase, disconnectDatabase } from '../src/config/db.js';

try {
  const connection = await connectDatabase();
  await connection.db.admin().ping();
  process.stdout.write(`MongoDB connection successful (${connection.name}).\n`);
} catch (error) {
  process.stderr.write('MongoDB connection check failed. Verify MONGODB_URI and network access.\n');
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
