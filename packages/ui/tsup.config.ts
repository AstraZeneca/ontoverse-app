import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  // @ontoverse/ui is entirely React client components, so mark the whole bundle
  // "use client" for Next's RSC boundary. (When server-safe utilities are added
  // later they should move to a dedicated subpath entry without this banner.)
  banner: { js: '"use client";' },
  external: [
    "react",
    "react-dom",
    "react/jsx-runtime",
    "@mui/material",
    "@mui/material/locale",
    "@mui/material/styles",
    "@mui/icons-material",
    "@emotion/react",
    "@emotion/styled",
    "d3",
    "leaflet",
    "react-leaflet",
    "zustand",
    "@ontoverse/core",
  ],
});
