"use client";

import { createContext, useContext } from "react";
import type { VisualisationStackContextValue } from "./types";

export const VisualisationStackContext =
  createContext<VisualisationStackContextValue | null>(null);

export function useVisualisationStack(): VisualisationStackContextValue {
  const ctx = useContext(VisualisationStackContext);
  if (!ctx) {
    throw new Error(
      "useVisualisationStack must be used within VisualisationStack",
    );
  }
  return ctx;
}
