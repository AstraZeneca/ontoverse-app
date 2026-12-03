export type ZoomLevelRange = {
  min: number;
  max: number;
};

/**
 * Configuration for a single connection type. An Ontoverse graph can carry many
 * connection types at once (e.g. a domain-specific link plus a generic
 * "co-authored" link); all of them are described here, keyed by a stable id in
 * {@link ConnectionsConfig.types}.
 *
 * Domain-neutral by design: the concrete `relationshipType`/`label` values (a
 * given app's custom link) live in the composing app's config, never in core.
 */
/** Whether links of a type are one-way, two-way, or chosen per-connection. */
export type ConnectionDirectionality =
  | "directed"
  | "bidirectional"
  | "user-selectable";

export interface ConnectionTypeConfig {
  /** Neo4j relationship type this connection maps to (validated as a safe identifier server-side). */
  relationshipType: string;
  /** Human-readable label shown in UI (buttons, filter toggle, connect dialog). */
  label: string;
  /** One-line explanation of what the connection means, shown next to its label. */
  description?: string;
  /**
   * Whether a connection of this type may point both ways. Simple alternative to
   * spelling out {@link ConnectionTypeConfig.directionality}: `false` makes the
   * type one-way only, `true` makes it mutual. `false` always wins over an
   * explicit `directionality`, so a one-way type can never be saved as mutual.
   */
  allowBidirectional?: boolean;
  /**
   * Explicit directionality. Left out, it is derived from `allowBidirectional`
   * during {@link normalizeConnectionsConfig} (see {@link resolveDirectionality}),
   * so every resolved config carries a concrete value.
   */
  directionality?: ConnectionDirectionality;
  /** Stroke color for connections of this type: graph edges, swatches, filter pill. */
  selectedColor?: string;
  /** Edge stroke width (px) for connections of this type. */
  edgeWidthPx?: number;
  /** Whether the UI exposes creating connections of this type. */
  canCreate?: boolean;
  /** Whether the UI exposes deleting connections of this type. */
  canDelete?: boolean;
  /**
   * Catch-all for Neo4j relationship types that are not listed under any other
   * configured connection. At most one type should set this; unknown edges are
   * then drawn, filtered, and labelled as this type.
   */
  fallback?: boolean;
  /**
   * Optional "show all vs show connected" visibility filter for this type. Types
   * take part in the connection-view filter unless `enabled` is explicitly
   * `false`; `label` names the "show all" state when this is the only type shown.
   */
  visibilityFilter?: {
    enabled: boolean;
    defaultMode: "show-all" | "show-connected";
    label?: string;
  };
}

/** All connection types available to an app, plus which one is the default. */
export interface ConnectionsConfig {
  /**
   * Shorthand for user-created relationship types whose id, Neo4j
   * relationship name, and default label all derive from the same identifier.
   * Richer entries in `types` with the same id override the generated defaults.
   */
  customEdges?: string[];
  /** Connection types keyed by a stable id (e.g. "mentions", "coauthored"). Multiple from day one. */
  types: Record<string, ConnectionTypeConfig>;
  /** Id (key of `types`) used when the UI/API does not specify a type. */
  defaultType?: string;
}

/**
 * Neo4j schema mapping. Structural (tree) labels/relationships live here so the
 * server's Cypher builders stay schema-parameterized instead of hardcoding names.
 * These are generic graph-structure terms, not domain terms.
 */
export interface SchemaConfig {
  /** Node label for leaf/item nodes. */
  itemLabel: string;
  /** Node label for grouping/collection nodes. */
  collectionLabel: string;
  /** Node label for clone nodes (an item duplicated across collections). */
  cloneLabel: string;
  /**
   * DB relationship-type names, keyed to the engine's semantic {@link EdgeKind}.
   * Optional because they are app/DB-specific: the composing app supplies them
   * and its data-adapter translates raw relationship strings into `EdgeKind`.
   * Core carries no concrete relationship-name literals.
   */
  /** Relationship: item/collection is a member of a collection (-> EdgeKind.MEMBERSHIP). */
  memberOfRelationship?: string;
  /** Relationship: collection is a parent of a sub-collection (-> EdgeKind.HIERARCHY). */
  parentOfRelationship?: string;
  /** Relationship linking clone nodes of the same item (-> EdgeKind.CLONE_LINK). */
  cloneLinkRelationship?: string;
  /** Similarity relationship across collections (-> EdgeKind.SIMILARITY_CROSS). */
  similarityCrossRelationship?: string;
  /** Similarity relationship within a collection (-> EdgeKind.SIMILARITY_WITHIN). */
  similarityWithinRelationship?: string;
}

/** API endpoint paths the client uses for generic CRUD. */
export interface ApiConfig {
  /** Endpoint returning the graph dataset (items + collections + connections). */
  items: string;
  /** Endpoint for node create/update/delete. */
  node: string;
  /** Endpoint for connection create/update/delete. */
  connection: string;
}

/** Feature flags toggling optional UI surfaces. */
export interface FeatureFlags {
  connect: boolean;
  connectionFilter: boolean;
  connectionList: boolean;
  /** Topbar control that restricts pack-graph labels to items, collections, or both. */
  labelVisibility: boolean;
  chat: boolean;
  config: boolean;
  delete: boolean;
}

/** Coarse edit/delete permissions (a white-label app can be read-only). */
export interface PermissionsConfig {
  canEdit?: boolean;
  canDelete?: boolean;
}

/** User-facing strings, keyed for i18n/white-labeling.
 *
 * Well-known keys used by core UI (apps may add their own):
 * - connectModalTitle, connectItemGroup, connectCollectionGroup, connectHint,
 *   connectSearchPlaceholder — connect / edit-connection dialog
 * - labelVisibilityAll, labelVisibilityItems, labelVisibilityCollections —
 *   captions for the topbar labels toggle (defaults: "All labels", "Items only",
 *   "Collections only")
 */
export type MessagesConfig = Record<string, string>;

/** Per-graph overrides of the visual/zoom tuning, merged over app-level defaults. */
export interface GraphInstanceConfig {
  graph?: DeepPartial<Config["graph"]>;
  zoom?: DeepPartial<Config["zoom"]>;
}

/**
 * Full shape of an Ontoverse app's static/compose-time configuration.
 * Build one by importing a preset from `@ontoverse/core` (or `./presets`)
 * and, optionally, overriding a subset of props via `createOntoverseConfig`.
 */
export interface Config {
  brand: {
    /** Primary mark shown in the top bar: plain text (e.g. your brand name) or image URL/path. */
    primary: string;
    /** Small label before the Ontoverse mark (e.g. "by"). */
    suffixPrefix: string;
    /** Ontoverse wordmark SVG or image URL/path. */
    suffixLogo: string;
  };
  graph: {
    /** When false, the contour-lines SVG group gets display:none and contours are not computed. */
    showContourLines: boolean;
    /** When true, collection/topic node circles are rendered (normally hidden). */
    showTopicCircles: boolean;
    /** When true, collection circles and labels can be clicked to select them. */
    clickableCollections: boolean;
    /** When false, item sub-labels (extra title lines) are never shown. */
    showItemSubLabels: boolean;
    /**
     * When true, item and clone circles are filled with each node's `color`
     * (set by the app's data adapter) instead of white.
     */
    fillItemsWithNodeColor?: boolean;
    /** Zoom level at which node labels start growing towards full size. */
    labelZoomPoint: number;
    /** Initial zoom level the graph mounts at. */
    defaultZoom: number;
    edgeStrokeWidth: number;
    nodeStrokeWidth: number;
    connectionEdgeWidthPx: number;
    connectionEdgeColor: string;
    /** Default grouping-link stroke color. */
    linkColor: string;
    /** Radius (px) used when laying out the topic "cloud" background. */
    cloudRadius: number;
    /**
     * Halo colour around item/leaf labels. Omit or `"none"` for no outline
     * (the default). Set to white so item names read on a dark map.
     */
    itemLabelStroke?: string;
    /** Halo thickness (px, pre-zoom) for item labels. Used when `itemLabelStroke` is set. */
    itemLabelStrokeWidth?: number;
  };
  contourLines: {
    CONTOURS_KEY_GRADIENT_COLORS: string[];
    populateNeighborsStep: number;
    contouringBandwidth: number;
    contouringThresholds: number;
  };
  zoom: {
    MIN_ZOOM: number;
    MAX_ZOOM: number;
    COLLECTION_ZOOM_MIN: number;
    COLLECTION_ZOOM_MAX: number;
    ZOOM_CONFIG: {
      /** Per-depth-level collection/topic label zoom ranges. Index 0 = root (null). */
      collectionZoom: (ZoomLevelRange | null)[];
      showItemNodeLabelAtZoomLevel: ZoomLevelRange;
      showItemNodeSubLabelAtZoomLevel: ZoomLevelRange;
      /** When set, shifts item sub-label (title) lines downward to reduce overlap. */
      nodeLabelDY?: number;
    };
  };

  // --- Domain-neutral app-level configuration (multi-graph / multi-connection) ---
  // Optional so existing visual presets stay focused on graph/zoom tuning;
  // `createOntoverseConfig` layers domain-neutral defaults so a resolved config
  // always carries these sections.

  /** Neo4j schema mapping (labels/relationships), used by schema-safe Cypher builders. */
  schema?: SchemaConfig;
  /** Generic CRUD endpoint paths. */
  api?: ApiConfig;
  /** User-facing strings (i18n / white-label). Flat English/default overlay. */
  labels?: MessagesConfig;
  /**
   * Per-locale verse overlays. Keys here win over the shared UI catalog for that
   * locale (connection type names, domain field labels, custom connect titles).
   */
  i18n?: Partial<Record<string, Record<string, string>>>;
  /**
   * Item/leaf fields searched by the generic filter text box. When omitted,
   * the filter searches title, label, and all scalar/array props.
   */
  filterBy?: string[];
  /** Optional UI feature flags. */
  features?: FeatureFlags;
  /** Coarse edit/delete permissions. */
  permissions?: PermissionsConfig;
  /** Per-graph overrides, keyed by graphId, merged over app-level graph/zoom. */
  graphs?: Record<string, GraphInstanceConfig>;
  /** Connection types (multiple from day one) + default. */
  connections?: ConnectionsConfig;
}

/**
 * Domain-neutral defaults for the app-level config sections. Layered UNDER any
 * preset and app overrides by {@link createOntoverseConfig}, so every resolved
 * config carries these sections without each visual preset having to repeat them.
 *
 * Intentionally free of any domain-specific values — apps supply their own
 * connection types, labels, and schema names via overrides.
 */
export const DEFAULT_APP_CONFIG: Required<
  Pick<
    Config,
    "schema" | "api" | "labels" | "features" | "permissions" | "connections"
  >
> = {
  schema: {
    // Domain-neutral node labels only; concrete DB relationship names are
    // supplied by the composing app (they are app/DB-specific, not core's).
    itemLabel: "Item",
    collectionLabel: "Collection",
    cloneLabel: "Clone",
  },
  api: {
    items: "/api/items",
    node: "/api/graph/node",
    connection: "/api/graph/connection",
  },
  labels: {},
  features: {
    connect: true,
    connectionFilter: true,
    connectionList: true,
    labelVisibility: true,
    chat: false,
    config: true,
    delete: true,
  },
  permissions: { canEdit: true, canDelete: true },
  connections: { customEdges: [], types: {} },
};

/** Recursively-optional version of `Config` (or any object) for partial overrides. */
export type DeepPartial<T> = T extends readonly unknown[]
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function mergeValue(baseValue: unknown, overrideValue: unknown): unknown {
  if (isPlainObject(baseValue)) {
    return deepMerge(baseValue, overrideValue as DeepPartial<typeof baseValue> | undefined);
  }
  if (Array.isArray(baseValue)) {
    return overrideValue === undefined ? [...baseValue] : overrideValue;
  }
  return overrideValue ?? baseValue;
}

/** Deep-clones `base`, applying any keys present in `overrides` (arrays replace, objects recurse). */
function deepMerge<T>(base: T, overrides: DeepPartial<T> | undefined): T {
  if (!isPlainObject(base)) {
    return (overrides ?? base) as T;
  }
  const overrideRecord = isPlainObject(overrides) ? overrides : undefined;
  const result: Record<string, unknown> = {};

  for (const key of Object.keys(base)) {
    result[key] = mergeValue(base[key], overrideRecord?.[key]);
  }

  if (overrideRecord) {
    for (const key of Object.keys(overrideRecord)) {
      if (!(key in base)) result[key] = overrideRecord[key];
    }
  }

  return result as T;
}

/**
 * Compose an app config from a predefined preset (MINI/SMALL/MEDIUM/LARGE, see
 * `./presets`) plus optional overrides for any subset of its props. Nested
 * objects are deep-merged; arrays (e.g. `collectionZoom`, gradient colors) in
 * `overrides` fully replace the base array rather than being concatenated.
 *
 * @example
 * import { ONTOVERSE_CONFIG_MEDIUM, createOntoverseConfig } from "@ontoverse/core";
 *
 * const config = createOntoverseConfig(ONTOVERSE_CONFIG_MEDIUM, {
 *   brand: { primary: "STUDYverse" },
 *   zoom: { ZOOM_CONFIG: { showItemNodeLabelAtZoomLevel: { min: 0.6, max: 40 } } },
 * });
 */
export function createOntoverseConfig(
  base: Config,
  overrides?: DeepPartial<Config>,
): Config {
  // Layer domain-neutral defaults UNDER the (visual) preset, then apply app
  // overrides on top. Preset and defaults have disjoint keys today, but merging
  // (rather than spreading) keeps this correct if a preset later sets a section.
  const withDefaults = deepMerge<Config>(
    DEFAULT_APP_CONFIG as unknown as Config,
    base as DeepPartial<Config>,
  );
  const resolved = deepMerge<Config>(withDefaults, overrides);
  if (resolved.connections) {
    resolved.connections = normalizeConnectionsConfig(resolved.connections);
  }
  return resolved;
}

/**
 * The directionality a type ends up with: `allowBidirectional: false` pins it to
 * one-way, an explicit `directionality` is otherwise honoured, and a type that
 * only says `allowBidirectional: true` becomes mutual. Types that say neither
 * keep the historical default of letting the user choose per connection.
 */
export function resolveDirectionality(
  type: ConnectionTypeConfig,
): ConnectionDirectionality {
  if (type.allowBidirectional === false) return "directed";
  if (type.directionality) return type.directionality;
  return type.allowBidirectional ? "bidirectional" : "user-selectable";
}

function customEdgeLabel(id: string): string {
  return id
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

/** Expand `customEdges` into the type registry; explicit `types` entries win. */
export function normalizeConnectionsConfig(
  connections: ConnectionsConfig,
): ConnectionsConfig {
  const customEdges = [...(connections.customEdges ?? [])];
  const unsafe = customEdges.find((id) => !/^[A-Za-z_]\w*$/.test(id));
  if (unsafe) {
    throw new Error(
      `Unsafe custom edge identifier: ${JSON.stringify(unsafe)}`,
    );
  }
  const duplicate = customEdges.find((id, index) => customEdges.indexOf(id) !== index);
  if (duplicate) {
    throw new Error(`Duplicate custom edge identifier: ${duplicate}`);
  }

  const generated: Record<string, ConnectionTypeConfig> = Object.fromEntries(
    customEdges.map((id) => [
      id,
      {
        relationshipType: id,
        label: customEdgeLabel(id),
        canCreate: true,
        canDelete: true,
      },
    ]),
  );
  const merged: Record<string, ConnectionTypeConfig> = { ...generated };
  for (const [id, type] of Object.entries(connections.types)) {
    merged[id] = { ...generated[id], ...type };
  }
  // Fill in a concrete directionality so every consumer (dialogs, forms, server)
  // reads one value instead of re-deriving it from `allowBidirectional`.
  const types: Record<string, ConnectionTypeConfig> = Object.fromEntries(
    Object.entries(merged).map(([id, type]) => [
      id,
      { ...type, directionality: resolveDirectionality(type) },
    ]),
  );

  return {
    ...connections,
    customEdges,
    types,
    defaultType:
      connections.defaultType ??
      (customEdges.length > 0 ? customEdges[0] : undefined),
  };
}
