/**
 * Selection maths for the connection-type filter.
 *
 * The store keeps an empty list to mean "no restriction", which is what a fresh
 * app and every app without a filter start from, and what keeps a connection
 * type added to the config later on visible by default. The menu, on the other
 * hand, needs a concrete list of ticked boxes — these two functions convert
 * between the stored form and the shown one.
 */

/** Ids to show as ticked. An empty stored selection means every type is on. */
export function shownTypeIds(
  stored: readonly string[],
  available: readonly string[],
): string[] {
  // Ids the config no longer knows about are dropped rather than counted.
  const known = available.filter((id) => stored.includes(id));
  return known.length === 0 ? [...available] : known;
}

/** Stored form of a selection: nothing, once everything is on. */
export function storedTypeIds(
  shown: readonly string[],
  available: readonly string[],
): string[] {
  return shown.length === available.length ? [] : [...shown];
}

/** The selection after ticking or unticking one type. */
export function toggleTypeId(shown: readonly string[], id: string): string[] {
  return shown.includes(id)
    ? shown.filter((selected) => selected !== id)
    : [...shown, id];
}

/** Why a connection type cannot be toggled right now, if it cannot. */
export type ConnectionTypeLock = "empty" | "only-one-left" | null;

/**
 * Whether a type's row is locked, and why.
 *
 * A type with no connections behind it is locked because turning it on or off
 * changes nothing on screen. The last type left on is locked too: an empty
 * selection is stored the same way as "all of them", so turning it off would
 * flip the view back to showing everything.
 */
export function connectionTypeLock(
  id: string,
  shown: readonly string[],
  counts: Readonly<Record<string, number>>,
): ConnectionTypeLock {
  if (!countFor(counts, id)) return "empty";
  return shown.length === 1 && shown[0] === id ? "only-one-left" : null;
}

/**
 * The type to fall back to when collapsing "all" down to one: the preferred one
 * when it has connections, else the first that has any, so collapsing never
 * lands on an empty view.
 */
export function firstTypeWithConnections(
  preferredId: string | undefined,
  available: readonly string[],
  counts: Readonly<Record<string, number>>,
): string {
  if (preferredId && countFor(counts, preferredId)) return preferredId;
  return (
    available.find((id) => countFor(counts, id)) ?? preferredId ?? available[0]
  );
}

function countFor(
  counts: Readonly<Record<string, number>>,
  id: string,
): number {
  return counts[id] ?? 0;
}
