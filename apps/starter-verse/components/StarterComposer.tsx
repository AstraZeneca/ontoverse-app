"use client";

import { Suspense } from "react";
import Typography from "@mui/material/Typography";
import {
  VisualisationStack,
  OntoverseMap,
  FolderTreeView,
  type ZoomTransform,
} from "@ontoverse/ui";

/**
 * The map only zooms to fit the whole graph on load when its initial zoom is all
 * zeros; the package's own default (k = 1) leaves the view at the origin, so the
 * graph sits to the right and partly off screen.
 */
const FIT_TO_VIEW: ZoomTransform = { x: 0, y: 0, k: 0 };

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
          initialZoom={FIT_TO_VIEW}
        />
        <FolderTreeView id="hierarchy-tree" label="Tree" />
      </VisualisationStack>
    </Suspense>
  );
}
