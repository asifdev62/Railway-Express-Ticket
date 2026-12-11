import { MongoClient } from "mongodb";

import 'dotenv/config'

const client = new MongoClient(process.env.MONGODB_URL as string);

export async function connectToMongoDB(): Promise<MongoClient> {
  try {
    await client.connect();
    console.warn("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.error(err);
    throw err;
  }
}

export const db = client.db('Railway-Express-Ticket')

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}
