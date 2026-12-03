"use client";

import { createContext, useContext } from "react";

/** Per-layer active state supplied by VisualisationStack. */
export const VisualizationActiveContext = createContext(false);

export function useVisualizationActive(): boolean {
  return useContext(VisualizationActiveContext);
}
