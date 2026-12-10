import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/api/server.ts"],
  format: ["esm"],
  target: "node22",
  platform: "node",
  clean: true,
  sourcemap: true,
  dts: false,
  noExternal: [/^@repo\//],
  external: ["@prisma/client", ".prisma/client"],
});
