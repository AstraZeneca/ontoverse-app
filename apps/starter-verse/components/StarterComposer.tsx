"use client";

import { Suspense } from "react";
import Typography from "@mui/material/Typography";
import {
  VisualisationStack,
  OntoverseMap,
  FolderTreeView,
} from "@ontoverse/ui";

/**
 * The visualization surface. A `VisualisationStack` swaps between any number of
 * graph views; each view shares the app-global, id-based selection, so
 * selecting a node in one view highlights it in the others.
 */
export default function StarterComposer({
  drawerOpen,
}: Readonly<{ drawerOpen: boolean }>) {
  return (
    <Suspense fallback={<Typography>Loading graph…</Typography>}>
      <VisualisationStack defaultActiveId="ontoverse-map" drawerOpen={drawerOpen}>
        <OntoverseMap
          id="ontoverse-map"
          label="Graph"
          keepMountedWhenInactive
          supportsZoomControls
          supportsConnectionFilter
          supportsLabelVisibility
        />
        <FolderTreeView id="hierarchy-tree" label="Tree" />
      </VisualisationStack>
    </Suspense>
  );
}
