import "../platform/load-env";

import { env } from "../infrastructure/config/env";
import { logger } from "../platform/logger";
import { createApp } from "./app";

const server = createApp().listen(env.API_PORT, () => {
  logger.info({ port: env.API_PORT }, "API listening");
});

let shuttingDown = false;

function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  logger.info({ signal }, "API shutting down");

  server.close((error) => {
    if (error) {
      logger.error({ err: error }, "API shutdown failed");
      process.exit(1);
    }

    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
