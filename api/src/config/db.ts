import { MongoClient } from "mongodb";

import { env } from "./env";

export const mongoClient = new MongoClient(env.mongodbUrl);

export const db = mongoClient.db(env.mongodbDbName);

let connection: Promise<MongoClient> | undefined;

export function connectToMongoDB(): Promise<MongoClient> {
  connection ??= mongoClient.connect();

  return connection;
}

// Call this only when your application terminates
export async function disconnectFromMongoDB(): Promise<void> {
  await mongoClient.close();
}
