/**
 * Typed connection client. The single source for connection create/update/
 * delete: it calls the configured connection endpoint (matching
 * `@ontoverse/server`'s `createConnectionRoute` contract) and, on success,
 * emits a typed {@link dispatchConnectionEvent} so every view refreshes from one
 * place. Domain-neutral: the connection type is resolved from config.
 */
import type { ConnectionsConfig } from "../lib/config";
import { resolveConnectionType } from "../lib/schema";
import { dispatchConnectionEvent } from "./connectionEvents";

export interface ConnectionClientOptions {
  /** Endpoint path for the connection route (from `config.api.connection`). */
  endpoint: string;
  /** Configured connection types; used to resolve the type id sent + emitted. */
  connections?: ConnectionsConfig;
  /** Optional graphId stamped on emitted events (multi-graph aware). */
  graphId?: string;
  /** Custom fetch implementation (defaults to the global `fetch`). */
  fetchImpl?: typeof fetch;
}

export interface CreateConnectionInput {
  sourceId: number;
  targetId: number;
  bidirectional?: boolean;
  /** Override the resolved connection type for this call. */
  connectionType?: string;
}

export interface UpdateConnectionInput {
  oldSourceId: number;
  oldTargetId: number;
  newSourceId: number;
  newTargetId: number;
  bidirectional?: boolean;
  /** New/target connection type (same meaning as POST). */
  connectionType?: string;
  /** Existing type when the edit changes type; defaults to `connectionType`. */
  oldConnectionType?: string;
}

export interface DeleteConnectionInput {
  sourceId: number;
  targetId: number;
  /** Also remove the reverse edge if present. */
  bothDirections?: boolean;
  connectionType?: string;
}

export interface ConnectionClient {
  create(input: CreateConnectionInput): Promise<void>;
  update(input: UpdateConnectionInput): Promise<void>;
  remove(input: DeleteConnectionInput): Promise<void>;
}

export function createConnectionClient(
  options: ConnectionClientOptions,
): ConnectionClient {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);

  const resolveTypeId = (explicit?: string): string =>
    resolveConnectionType(options.connections, explicit)?.id ?? explicit ?? "";

  async function send(method: string, body: Record<string, unknown>): Promise<void> {
    if (!fetchImpl) throw new Error("No fetch implementation available.");
    const res = await fetchImpl(options.endpoint, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const parsed = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(parsed?.error || res.statusText || `${method} failed`);
    }
  }

  return {
    async create(input) {
      const connectionType = resolveTypeId(input.connectionType);
      await send("POST", {
        sourceId: input.sourceId,
        targetId: input.targetId,
        bidirectional: input.bidirectional,
        connectionType: input.connectionType,
      });
      dispatchConnectionEvent({
        action: "created",
        connectionType,
        sourceId: input.sourceId,
        targetId: input.targetId,
        bidirectional: input.bidirectional,
        graphId: options.graphId,
      });
    },

    async update(input) {
      const connectionType = resolveTypeId(input.connectionType);
      const oldConnectionType = input.oldConnectionType
        ? resolveTypeId(input.oldConnectionType)
        : undefined;
      await send("PUT", {
        oldSourceId: input.oldSourceId,
        oldTargetId: input.oldTargetId,
        newSourceId: input.newSourceId,
        newTargetId: input.newTargetId,
        bidirectional: input.bidirectional,
        connectionType: input.connectionType,
        oldConnectionType: input.oldConnectionType,
      });
      dispatchConnectionEvent({
        action: "updated",
        connectionType,
        oldConnectionType:
          oldConnectionType && oldConnectionType !== connectionType
            ? oldConnectionType
            : undefined,
        sourceId: input.newSourceId,
        targetId: input.newTargetId,
        bidirectional: input.bidirectional,
        oldSourceId: input.oldSourceId,
        oldTargetId: input.oldTargetId,
        graphId: options.graphId,
      });
    },

    async remove(input) {
      const connectionType = resolveTypeId(input.connectionType);
      await send("DELETE", {
        sourceId: input.sourceId,
        targetId: input.targetId,
        bothDirections: input.bothDirections,
        connectionType: input.connectionType,
      });
      dispatchConnectionEvent({
        action: "deleted",
        connectionType,
        sourceId: input.sourceId,
        targetId: input.targetId,
        graphId: options.graphId,
      });
    },
  };
}
