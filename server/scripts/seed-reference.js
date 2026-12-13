import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { seedReferenceData } from '../src/services/referenceSeed.service.js';

try {
  await connectDatabase();
  const counts = await seedReferenceData();
  process.stdout.write(`Reference data ready: ${counts.ingredients} ingredients, ${counts.recipes} built-in recipes.\n`);
} catch (error) {
  process.stderr.write('Reference seed failed. Verify the database connection and reference data.\n');
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
