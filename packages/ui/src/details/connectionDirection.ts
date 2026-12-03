import type { ConnectableOption } from "./useConnectableNodes";

/** Which way round the two picked ends are linked. */
export type ConnectionDirection = "forward" | "both" | "backward";

/**
 * How much say the user has over direction: directed types can be flipped
 * one way or the other, bidirectional types are always mutual, and
 * user-selectable types also offer both-ways.
 */
export type ConnectionDirectionality = "directed" | "bidirectional" | "user-selectable";

/** The link a connection form describes, in the shape the API takes. */
export interface ResolvedConnectionEnds {
  fromId: number;
  toId: number;
  bidirectional: boolean;
}

/** Directed and user-selectable types let the user pick which way the arrow points. */
export function canSelectDirection(
  directionality: ConnectionDirectionality,
): boolean {
  return directionality !== "bidirectional";
}

/** Only user-selectable types may be saved as a mutual pair. */
export function canSelectBothWays(
  directionality: ConnectionDirectionality,
): boolean {
  return directionality === "user-selectable";
}

/** A type fixed as bidirectional links both ways whatever the form says. */
export function isBidirectional(
  direction: ConnectionDirection,
  directionality: ConnectionDirectionality,
): boolean {
  if (directionality === "bidirectional") return true;
  if (directionality === "directed") return false;
  return direction === "both";
}

/** Where a form starts: as the type dictates, or as the existing link is drawn. */
export function initialDirection(
  directionality: ConnectionDirectionality,
  hasReverse = false,
): ConnectionDirection {
  if (directionality === "directed") return "forward";
  return directionality === "bidirectional" || hasReverse ? "both" : "forward";
}

/**
 * Keep a one-way choice when the new type still allows it; drop "both" when
 * the type is directed; snap to mutual when the type is always bidirectional.
 */
export function directionForType(
  current: ConnectionDirection,
  nextDirectionality: ConnectionDirectionality,
): ConnectionDirection {
  if (nextDirectionality === "bidirectional") return "both";
  if (nextDirectionality === "directed" && current === "both") return "forward";
  return current;
}

export function resolveConnectionEnds(
  source: ConnectableOption | null,
  target: ConnectableOption | null,
  direction: ConnectionDirection,
  directionality: ConnectionDirectionality,
): ResolvedConnectionEnds | null {
  if (!source || !target) return null;
  const bidirectional = isBidirectional(direction, directionality);
  return direction === "backward"
    ? { fromId: target.id, toId: source.id, bidirectional }
    : { fromId: source.id, toId: target.id, bidirectional };
}

/**
 * The two ends in reading order for the preview, so its arrow always points
 * right and swapping the direction swaps the names under it.
 */
export function previewOrder<T>(
  source: T,
  target: T,
  direction: ConnectionDirection,
): [T, T] {
  return direction === "backward" ? [target, source] : [source, target];
}
