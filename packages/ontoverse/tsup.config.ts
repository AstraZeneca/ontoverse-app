import { defineConfig } from "tsup";
import path from "path";

const alias = {
  "@/components/graphs": path.resolve(__dirname, "src/graph"),
  "@/components/maps": path.resolve(__dirname, "src/maps/components"),
  "@/components/visualizations": path.resolve(__dirname, "src/visualizations"),
  "@/components/ZoomWidget": path.resolve(__dirname, "src/ZoomWidget"),
  "@/components/layout/DrawerHeader": path.resolve(__dirname, "src/lib/layout"),
  "@/components/GraphDataContext": path.resolve(__dirname, "src/context/OntoverseContext"),
  "@/lib/maps": path.resolve(__dirname, "src/maps"),
  "@/lib/items": path.resolve(__dirname, "src/items"),
  "@/lib/state": path.resolve(__dirname, "src/selection"),
  "@/lib/layout": path.resolve(__dirname, "src/lib/layout"),
  "@/lib/config": path.resolve(__dirname, "src/lib/config"),
  "@/lib/utils": path.resolve(__dirname, "src/lib/utils"),
  "@/model": path.resolve(__dirname, "src/model"),
};

const entry = {
  index: "src/index.ts",
  "selection/index": "src/selection/index.ts",
  "model/index": "src/model/public.ts",
  "config/index": "src/lib/config-public.ts",
};

const external = [
  "react",
  "react-dom",
  "react/jsx-runtime",
  "@mui/material",
  "@mui/icons-material",
  "@emotion/react",
  "@emotion/styled",
  "d3",
  "leaflet",
  "react-leaflet",
  "zustand",
  "next/navigation",
];

export default defineConfig([
  {
    // ESM build. Code-splitting is REQUIRED here so dynamic `import()`
    // boundaries (e.g. the Leaflet-backed map, lazily loaded in @ontoverse/ui)
    // stay in their own chunk instead of being
    // inlined into the main barrel with their static `import "leaflet"` hoisted
    // to the top — which would eagerly evaluate browser-only code and break SSR
    // ("window is not defined"). Stable chunk names avoid the hashed-filename
    // churn that upsets Next's dev watcher when core rebuilds.
    entry,
    format: ["esm"],
    dts: true,
    sourcemap: true,
    clean: true,
    splitting: true,
    external,
    esbuildOptions(options) {
      options.alias = { ...options.alias, ...alias };
      // Content-hashed chunk names: unique per shared/lazy chunk and stable
      // as long as content is unchanged (only churn on real rebuilds).
      options.chunkNames = "chunks/[name]-[hash]";
    },
  },
  {
    // CJS build. esbuild code-splitting only supports ESM, so CJS is emitted
    // without splitting. CJS consumers (rare for this client-heavy package)
    // resolve modules lazily via the emitted `__esm`/`require` interop, so the
    // eager-Leaflet SSR hazard above does not apply the same way.
    entry,
    format: ["cjs"],
    dts: false,
    sourcemap: true,
    clean: false,
    splitting: false,
    external,
    esbuildOptions(options) {
      options.alias = { ...options.alias, ...alias };
    },
  },
]);
