import type { Config } from "../config";
import { ONTOVERSE_CONFIG_MINI } from "./mini";
import { ONTOVERSE_CONFIG_SMALL } from "./small";
import { ONTOVERSE_CONFIG_MEDIUM } from "./medium";
import { ONTOVERSE_CONFIG_LARGE } from "./large";

export { ONTOVERSE_CONFIG_MINI } from "./mini";
export { ONTOVERSE_CONFIG_SMALL } from "./small";
export { ONTOVERSE_CONFIG_MEDIUM } from "./medium";
export { ONTOVERSE_CONFIG_LARGE } from "./large";

/** Convenience lookup for apps that pick a preset by name (e.g. from an env var). */
export const ONTOVERSE_PRESETS = {
  MINI: ONTOVERSE_CONFIG_MINI,
  SMALL: ONTOVERSE_CONFIG_SMALL,
  MEDIUM: ONTOVERSE_CONFIG_MEDIUM,
  LARGE: ONTOVERSE_CONFIG_LARGE,
} as const satisfies Record<string, Config>;

export type OntoversePresetName = keyof typeof ONTOVERSE_PRESETS;
