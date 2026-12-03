/**
 * Injectable dependencies for the route factories. Kept framework-agnostic
 * (Web `Request`) and free of module-global state (driver, cache, and logger
 * are all provided by the composing app).
 */
import type { Record as Neo4jRecord } from "neo4j-driver";
import type { ConnectionsConfig, SchemaConfig } from "@ontoverse/core/config";
import type { DriverFactory } from "./neo4j";

/** Structured logger sink (defaults to a no-op). */
export interface Logger {
  info?: (message: string, meta?: unknown) => void;
  warn?: (message: string, meta?: unknown) => void;
  error?: (message: string, meta?: unknown) => void;
}

/**
 * Injectable cache. Read routes may use `get`/`set`; every mutating route calls
 * `invalidate` after a successful write. Not a module-global — the app owns it.
 */
export interface CacheAdapter<T = unknown> {
  get?: () => T | null | Promise<T | null>;
  set?: (value: T) => void | Promise<void>;
  invalidate: () => void | Promise<void>;
}

/** Result of a per-request body validation hook. */
export interface ValidationResult {
  valid: boolean;
  errors?: string[];
}

/** Per-request body validator, keyed by resource kind (e.g. "connection"). */
export type Validator = (body: unknown, kind: string) => ValidationResult;

/** Authorization gate per action (e.g. "read-items", "delete-node"). */
export type Authorizer = (req: Request, action: string) => boolean | Promise<boolean>;

/** Dependencies shared by every route factory. */
export interface BaseRouteDeps {
  /** Returns a Neo4j driver; called per request so pooling stays with the app. */
  driverFactory: DriverFactory;
  /** Neo4j schema (labels + relationship names); validated before Cypher use. */
  schema: SchemaConfig;
  /** Optional authorization gate. */
  authorize?: Authorizer;
  /** Optional logger; defaults to no-op. */
  logger?: Logger;
}

/** Dependencies for {@link createItemsRoute}. */
export interface ItemsRouteDeps extends BaseRouteDeps {
  /** Transforms raw graph-data records into the JSON response payload. */
  transform: (records: Neo4jRecord[]) => unknown | Promise<unknown>;
  /** Optional read cache (get/set) + invalidation. */
  cache?: CacheAdapter;
  /** Optional override of the schema-built graph-data query. */
  query?: string;
}

/** Dependencies for {@link createNodeRoute}. */
export interface NodeRouteDeps extends BaseRouteDeps {
  /** Cache invalidated after a successful delete. */
  cache?: CacheAdapter;
  /** Optional body validation. */
  validate?: Validator;
}

/** Context passed to {@link ConnectionRouteDeps.connectionProperties}. */
export interface ConnectionWriteContext {
  request: Request;
  operation: "create-connection" | "update-connection";
  /** Resolved connection type id (config key). */
  connectionType: string;
  sourceId: number;
  targetId: number;
}

/**
 * App-defined relationship properties. Values must be Neo4j property values:
 * primitives, or arrays of one primitive type. `null`/`undefined` entries are
 * dropped (Neo4j does not store null properties).
 */
export type ConnectionProperties = Record<string, unknown>;

/** Context passed to {@link ConnectionRouteDeps.canModifyConnection}. */
export interface ConnectionModifyContext {
  request: Request;
  operation: "update-connection" | "delete-connection";
  /** Resolved connection type id of the relationship being changed. */
  connectionType: string;
  sourceId: number;
  targetId: number;
  /** Stored properties of the existing relationship (raw driver values). */
  properties: Record<string, unknown>;
}

/** Dependencies for {@link createConnectionRoute}. */
export interface ConnectionRouteDeps extends BaseRouteDeps {
  /** Connection types (+ default) available to this route. */
  connections: ConnectionsConfig;
  /** Cache invalidated after a successful mutation. */
  cache?: CacheAdapter;
  /** Optional body validation. */
  validate?: Validator;
  /**
   * Allow collection nodes as connection endpoints (defaults to false, i.e.
   * item/clone only). Client config lives outside this package, so an app that
   * lets users select collections passes its own flag through here.
   */
  allowCollectionEndpoints?: boolean;
  /**
   * Extra properties set on a connection when it is first created (e.g.
   * `{ createdBy: userId }`). Not applied to an already-existing connection.
   * Keys owned by the package (`createdAt`, `source`) are rejected.
   */
  connectionProperties?: (
    ctx: ConnectionWriteContext,
  ) => ConnectionProperties | Promise<ConnectionProperties>;
  /**
   * Per-connection permission check for edits and deletes, given the stored
   * properties of the existing relationship (e.g. allow only its creator, or
   * an admin). Called inside the write transaction for every relationship the
   * change would remove — both directions of a mutual pair — so the check and
   * the write cannot interleave with another change. Returning false rejects
   * the whole change with 403. Runs after `authorize`, which gates the action
   * as a whole.
   */
  canModifyConnection?: (ctx: ConnectionModifyContext) => boolean | Promise<boolean>;
}
