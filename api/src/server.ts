import app from "./app";
import { promoteBootstrapAdmins } from "./auth/bootstrap-admins";
import { connectToMongoDB } from "./config/db";
import { env } from "./config/env";

async function start(): Promise<void> {
  await connectToMongoDB();
  await promoteBootstrapAdmins();

  app.listen(env.port);
}

void start().catch((error: unknown) => {
  console.error("Failed to start the API", error);
  process.exit(1);
});
