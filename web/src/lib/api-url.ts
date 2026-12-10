import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * The repository keeps a single `.env` at the root so the API and the web app
 * share one source of truth. Next.js only loads `.env` files from `web/`, so we
 * load the root file here before reading API settings.
 */
const rootEnvPath = resolve(process.cwd(), "../.env");

if (existsSync(rootEnvPath)) {
  process.loadEnvFile(rootEnvPath);
}

export const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
