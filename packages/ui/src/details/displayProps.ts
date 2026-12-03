export interface DisplayField {
  label: string;
  value: string;
}

/** Turn a prop key (camelCase / snake_case) into a human label. */
export function humanizeKey(key: string): string {
  const spaced = key
    .replace(/[_-]+/g, " ")
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .trim();
  if (!spaced) return key;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Render a scalar / string[] prop value as a display string, or null if empty. */
function toDisplayValue(value: unknown): string | null {
  if (value == null || value === "" || value === false) return null;
  if (typeof value === "string" || typeof value === "number" || value === true) {
    return String(value);
  }
  if (Array.isArray(value)) {
    const parts = value
      .filter((v) => v != null && v !== "")
      .map((v) => String(v));
    return parts.length ? parts.join(", ") : null;
  }
  return null;
}

export interface CollectDisplayPropsOptions {
  /** Keys to skip (already surfaced elsewhere). */
  excludeKeys?: string[];
}

/**
 * Flatten an item's `props` into label/value display fields, skipping empty
 * values, nested objects, and any excluded keys. Domain-neutral: it introspects
 * whatever props the item carries.
 */
export function collectDisplayProps(
  props: unknown,
  options: CollectDisplayPropsOptions = {},
): DisplayField[] {
  if (props == null || typeof props !== "object") return [];
  const exclude = new Set(options.excludeKeys ?? []);
  const fields: DisplayField[] = [];
  for (const [key, raw] of Object.entries(props as Record<string, unknown>)) {
    if (exclude.has(key)) continue;
    const value = toDisplayValue(raw);
    if (value == null) continue;
    fields.push({ label: humanizeKey(key), value });
  }
  return fields;
}
