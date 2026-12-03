import type { ConnectionDialogState } from "./types";

/** Which entity kinds the shared selection currently resolves to. */
export interface SelectionPresence {
  hasSelectedItem: boolean;
  hasSelectedCollection: boolean;
  hasSelectedConnection: boolean;
}

/**
 * The details drawer should auto-open whenever the shared selection resolves to
 * something worth showing (an item, a collection, or a connection). Pure so the
 * behavior is unit-testable without React.
 */
export function shouldAutoOpenDrawer(presence: SelectionPresence): boolean {
  return (
    presence.hasSelectedItem ||
    presence.hasSelectedCollection ||
    presence.hasSelectedConnection
  );
}

/** Context used to fill in the connect dialog's unset fields from app state. */
export interface ConnectionDialogContext {
  /** Item id of the last-selected item (source fallback). */
  lastSelectedItemId?: number;
  /** Node id of the last-selected collection (source fallback when connectable). */
  lastSelectedCollectionId?: number;
  /** Active graph id (launch-graph fallback for zoom-to). */
  activeGraphId?: string | null;
  /** Default connection type id from config. */
  defaultConnectionType?: string;
}

/**
 * Build the connect dialog state, resolving source/target/type/launch-graph from
 * explicit options first, then falling back to the shared selection + active
 * graph + configured default connection type.
 *
 * Item and collection sources are mutually exclusive in practice: selecting one
 * kind clears the other, so at most one fallback id is set.
 */
export function buildConnectionDialogState(
  opts: Partial<Omit<ConnectionDialogState, "open">> | undefined,
  ctx: ConnectionDialogContext,
): ConnectionDialogState {
  return {
    open: true,
    connectionType: opts?.connectionType ?? ctx.defaultConnectionType,
    sourceId:
      opts?.sourceId ?? ctx.lastSelectedItemId ?? ctx.lastSelectedCollectionId,
    targetId: opts?.targetId,
    launchGraphId: opts?.launchGraphId ?? ctx.activeGraphId ?? undefined,
  };
}

/** The closed connect-dialog state (source/target/type cleared). */
export const CLOSED_CONNECTION_DIALOG: ConnectionDialogState = { open: false };
