import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

let replicaSet;

export async function startTestDatabase() {
  replicaSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  await mongoose.connect(replicaSet.getUri('usefirst-test'));
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.syncIndexes()));
}

export async function clearTestDatabase() {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) => collection.deleteMany({})),
  );
}

export async function stopTestDatabase() {
  await mongoose.disconnect();
  await replicaSet?.stop();
}
