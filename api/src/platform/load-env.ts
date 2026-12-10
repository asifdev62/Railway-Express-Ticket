import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "dotenv";

const candidates = [
  resolve(import.meta.dirname, "../../.env"),
  resolve(import.meta.dirname, "../../../.env"),
];

for (const path of candidates) {
  if (existsSync(path)) {
    config({ path, quiet: true });
  }
}
