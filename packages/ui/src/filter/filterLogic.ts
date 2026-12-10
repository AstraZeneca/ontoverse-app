import { NodeKind, type BranchNodeByD3, getItemId } from "@ontoverse/core";

export type SortDirection = "asc" | "desc";

export type Comparator = (
  a: BranchNodeByD3<unknown, unknown>,
  b: BranchNodeByD3<unknown, unknown>,
) => number;

/** Read a field off a node's `data`, falling back to `data.props`. */
export function getNodeField(
  node: BranchNodeByD3<unknown, unknown>,
  field: string,
): unknown {
  const data = node.data as unknown as Record<string, unknown>;
  if (data[field] != null) return data[field];
  const props = data.props as Record<string, unknown> | undefined;
  return props?.[field];
}

/** Ascending comparator over a string field (case/locale aware). */
export function byStringField(field: string): Comparator {
  return (a, b) =>
    String(getNodeField(a, field) ?? "").localeCompare(
      String(getNodeField(b, field) ?? ""),
    );
}

/** Ascending comparator over a numeric field. */
export function byNumberField(field: string): Comparator {
  return (a, b) =>
    Number(getNodeField(a, field) ?? 0) - Number(getNodeField(b, field) ?? 0);
}

/** Apply a comparator, reversing for descending direction. */
export function sortItems<T extends BranchNodeByD3<unknown, unknown>>(
  items: T[],
  comparator: Comparator,
  direction: SortDirection,
): T[] {
  const sorted = [...items].sort(comparator);
  return direction === "desc" ? sorted.reverse() : sorted;
}

/**
 * Default full-text predicate: matches the query (case-insensitive) against a
 * node's `title`/`label` and every string / number / string[] value in `props`.
 * Domain-neutral — apps needing narrower/field-specific search pass their own.
 */
export function defaultMatchesQuery(
  node: BranchNodeByD3<unknown, unknown>,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const data = node.data as unknown as Record<string, unknown>;
  const haystacks: string[] = [];
  const push = (v: unknown) => {
    if (v == null) return;
    if (typeof v === "string" || typeof v === "number") {
      haystacks.push(String(v));
    } else if (Array.isArray(v)) {
      haystacks.push(v.map((x) => String(x)).join(" "));
    }
  };

  push(data.title);
  push(data.label);
  const props = data.props as Record<string, unknown> | undefined;
  if (props) for (const value of Object.values(props)) push(value);

  return haystacks.some((h) => h.toLowerCase().includes(q));
}

/** Match a query against configured item/leaf fields. */
export function matchesQueryByFields(
  node: BranchNodeByD3<unknown, unknown>,
  query: string,
  fields: readonly string[],
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  return fields.some((field) => {
    const value = getNodeField(node, field);
    if (value == null) return false;
    const text = Array.isArray(value)
      ? value.map((entry) => String(entry)).join(" ")
      : String(value);
    return text.toLowerCase().includes(q);
  });
}

/** Walk the subtree rooted at `node` (inclusive), visiting every descendant. */
function forEachDescendant(
  node: BranchNodeByD3<unknown, unknown>,
  visit: (n: BranchNodeByD3<unknown, unknown>) => void,
): void {
  visit(node);
  for (const child of node.children ?? []) forEachDescendant(child, visit);
}

/** Canonical item ids attached under a collection node (including nested collections). */
export function collectItemIdsUnderCollection(
  collection: BranchNodeByD3<unknown, unknown>,
): Set<number> {
  const ids = new Set<number>();
  forEachDescendant(collection, (node) => {
    if (node.data.typeNumber === NodeKind.Collection) return;
    ids.add(getItemId(node));
  });
  return ids;
}

/** Restrict a flat item list to those under the given collection (no-op when null). */
export function filterByCollection<T extends BranchNodeByD3<unknown, unknown>>(
  items: T[],
  collection: BranchNodeByD3<unknown, unknown> | null | undefined,
): T[] {
  if (!collection) return items;
  const allowed = collectItemIdsUnderCollection(collection);
  return items.filter((item) => allowed.has(getItemId(item)));
}

/** Map a set of connected D3-node ids to their canonical item ids. */
export function collectConnectedItemIds(
  nodes: BranchNodeByD3<unknown, unknown>[],
  connectedNodeIds: Set<number>,
): Set<number> {
  const ids = new Set<number>();
  for (const node of nodes) {
    if (connectedNodeIds.has(node.data.id)) ids.add(getItemId(node));
  }
  return ids;
}

/** Hide items that are not connected when "show all" is off (mirrors the graph). */
export function filterByConnectionVisibility<
  T extends BranchNodeByD3<unknown, unknown>,
>(items: T[], showAll: boolean, connectedItemIds: Set<number>): T[] {
  if (showAll) return items;
  return items.filter((item) => connectedItemIds.has(getItemId(item)));
}
