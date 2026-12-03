"use client";

import Box from "@mui/material/Box";
import ZoomWidget from "./ZoomWidget";
import { useVisualisationStack } from "./VisualisationStackContext";

/** Renders zoom controls when the active visualization opts in via `supportsZoomControls`. */
export default function VisualizationZoomControls() {
  const stack = useVisualisationStack();
  const active = stack.definitions.find((d) => d.id === stack.activeId);
  if (!active?.supportsZoomControls) return null;

  return (
    <Box
      sx={{
        position: "absolute",
        right: 16,
        bottom: 16,
        zIndex: 1200,
        pointerEvents: "auto",
      }}
    >
      <ZoomWidget />
    </Box>
  );
}
