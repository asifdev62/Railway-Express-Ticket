import { pino } from "pino";

import { env } from "../infrastructure/config/env";

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: "railway-ticket-api" },
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", "res.headers['set-cookie']"],
    censor: "[redacted]",
  },
});
