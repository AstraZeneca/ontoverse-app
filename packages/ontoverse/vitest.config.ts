import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const abs = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Mirror of tsconfig `paths` (most specific first so prefix matches win).
export default defineConfig({
  resolve: {
    alias: [
      { find: "@/components/graphs", replacement: abs("./src/graph") },
      { find: "@/components/maps", replacement: abs("./src/maps/components") },
      { find: "@/components/visualizations", replacement: abs("./src/visualizations") },
      { find: "@/components/ZoomWidget", replacement: abs("./src/ZoomWidget") },
      { find: "@/components/layout/DrawerHeader", replacement: abs("./src/lib/layout") },
      { find: "@/components/GraphDataContext", replacement: abs("./src/context/OntoverseContext") },
      { find: "@/lib/layout", replacement: abs("./src/lib/layout") },
      { find: "@/lib/maps", replacement: abs("./src/maps") },
      { find: "@/lib/items", replacement: abs("./src/items") },
      { find: "@/lib/state", replacement: abs("./src/selection") },
      { find: "@/lib/config", replacement: abs("./src/lib/config") },
      { find: "@/lib/env", replacement: abs("./src/lib/env") },
      { find: "@/lib/utils", replacement: abs("./src/lib/utils") },
      { find: "@/model", replacement: abs("./src/model") },
    ],
  },
});
