import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  // Server-only: no React/MUI/d3. Keep runtime deps external.
  external: ["neo4j-driver", "@ontoverse/core"],
});
