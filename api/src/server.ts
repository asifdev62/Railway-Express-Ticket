import app from "./app";
import { connectToMongoDB } from "./config/db";
import { env } from "./config/env";

async function start(): Promise<void> {
  await connectToMongoDB();

  app.listen(env.port);
}

void start().catch((error: unknown) => {
  console.error("Failed to start the API", error);
  process.exit(1);
});
