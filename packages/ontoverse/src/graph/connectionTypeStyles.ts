/**
 * Per-connection-type edge styling, registered from the app config so the
 * D3/imperative renderer can colour a line by the kind of connection it stands
 * for without reaching into React or the config object graph.
 *
 * Mirrors the {@link GRAPH_CONFIG} pattern: a mutable module singleton populated
 * by `initGraphConfig()` and read directly by per-edge accessor callbacks.
 */
import type { ConnectionsConfig } from "@/lib/config";

export interface ConnectionTypeStyle {
  color?: string;
  widthPx?: number;
}

const styles = new Map<string, ConnectionTypeStyle>();
let fallbackColor: string | undefined;
let fallbackWidthPx: number | undefined;

/** (Re)populate the registry from the resolved app config. */
export function setConnectionTypeStyles(
  connections: ConnectionsConfig | undefined,
): void {
  styles.clear();
  fallbackColor = undefined;
  fallbackWidthPx = undefined;
  for (const [id, type] of Object.entries(connections?.types ?? {})) {
    styles.set(id, { color: type.selectedColor, widthPx: type.edgeWidthPx });
    if (type.fallback) {
      fallbackColor = type.selectedColor;
      fallbackWidthPx = type.edgeWidthPx;
    }
  }
}

/** Configured stroke colour for a connection type, if it has one. */
export function connectionTypeColor(
  connectionType: string | undefined,
): string | undefined {
  if (connectionType) {
    const color = styles.get(connectionType)?.color;
    if (color) return color;
  }
  return fallbackColor;
}

/** Configured stroke width (px) for a connection type, if it has one. */
export function connectionTypeWidthPx(
  connectionType: string | undefined,
): number | undefined {
  if (connectionType) {
    const width = styles.get(connectionType)?.widthPx;
    if (width != null) return width;
  }
  return fallbackWidthPx;
}

/** Every distinct colour in use, so the renderer can prepare one marker each. */
export function connectionTypeColors(): string[] {
  const colors = new Set<string>();
  for (const { color } of styles.values()) {
    if (color) colors.add(color);
  }
  return [...colors];
}
