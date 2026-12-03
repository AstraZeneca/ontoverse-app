/**
 * Typed connection events — the single, domain-neutral notification source for
 * connection mutations. Replaces earlier app-specific `*-connection-created` /
 * `*-connection-changed` DOM events.
 *
 * All views (graph, map, tree, filter) subscribe via {@link onConnectionEvent};
 * the {@link ConnectionClient} is the only dispatcher (via {@link dispatchConnectionEvent}).
 * Events are namespaced `ontoverse:connection-*` and carry `{ graphId?,
 * connectionType, sourceId, targetId, ... }` so multi-graph consumers can scope
 * their reactions.
 */
export type ConnectionEventAction = "created" | "updated" | "deleted";

export interface ConnectionEventDetail {
  action: ConnectionEventAction;
  /** Configured connection type id (e.g. "mentions"). */
  connectionType: string;
  /** For updates this is the NEW source/target; for create/delete the affected pair. */
  sourceId: number;
  targetId: number;
  /** Whether the mutation applied to both directions. */
  bidirectional?: boolean;
  /** For updates: the previous endpoints that were replaced. */
  oldSourceId?: number;
  oldTargetId?: number;
  /** For updates that change type: the previous configured type id. */
  oldConnectionType?: string;
  /** Graph that originated the change (multi-graph aware; optional). */
  graphId?: string;
}

/** DOM event names per action. */
export const CONNECTION_EVENT_NAMES: Record<ConnectionEventAction, string> = {
  created: "ontoverse:connection-created",
  updated: "ontoverse:connection-updated",
  deleted: "ontoverse:connection-deleted",
};

/** Dispatch a typed connection event on the global target (no-op server-side). */
export function dispatchConnectionEvent(detail: ConnectionEventDetail): void {
  if (typeof globalThis.dispatchEvent !== "function") return;
  globalThis.dispatchEvent(
    new CustomEvent<ConnectionEventDetail>(CONNECTION_EVENT_NAMES[detail.action], {
      detail,
    }),
  );
}

/**
 * Subscribe to connection events. Returns an unsubscribe function. By default
 * listens to all actions; pass `actions` to narrow (e.g. `["created"]`).
 */
export function onConnectionEvent(
  handler: (detail: ConnectionEventDetail) => void,
  actions: ConnectionEventAction[] = ["created", "updated", "deleted"],
): () => void {
  if (typeof globalThis.addEventListener !== "function") return () => {};
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<ConnectionEventDetail>).detail;
    if (detail) handler(detail);
  };
  for (const action of actions) {
    globalThis.addEventListener(CONNECTION_EVENT_NAMES[action], listener);
  }
  return () => {
    for (const action of actions) {
      globalThis.removeEventListener(CONNECTION_EVENT_NAMES[action], listener);
    }
  };
}
