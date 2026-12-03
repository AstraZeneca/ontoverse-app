import type { ReactNode } from "react";
import type { GraphNodeType } from "@ontoverse/core";

/**
 * A pluggable item-detail renderer. Apps register one per item "kind" (e.g.
 * "person", "publication"); the highest-priority definition whose `matches`
 * returns true wins. A catch-all default (priority 0, `matches: () => true`)
 * keeps the panel working for unknown items.
 */
export interface DetailDefinition {
  kind: string;
  /** Human label shown as the type chip (e.g. "Article"). */
  displayName: string;
  /** Higher priority wins when several definitions match. */
  priority: number;
  matches: (node: GraphNodeType) => boolean;
  /** Title override; defaults to node.title. */
  getTitle?: (node: GraphNodeType) => string;
  /** When it returns a URL, the title renders as an external link. */
  titleLink?: (node: GraphNodeType) => string | undefined;
  renderBody: (node: GraphNodeType) => ReactNode;
}

/**
 * Pick the winning definition for a node: highest-priority match, falling back
 * to the last definition (expected to be a catch-all).
 */
export function resolveDetailDefinition(
  definitions: DetailDefinition[],
  node: GraphNodeType,
): DetailDefinition | undefined {
  const matched = definitions
    .filter((d) => d.matches(node))
    .sort((a, b) => b.priority - a.priority);
  return matched[0] ?? definitions[definitions.length - 1];
}
