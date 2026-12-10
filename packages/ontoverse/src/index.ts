export type {
  OntoverseGraphData,
  OntoverseSelection,
} from "./context/types";

export {
  SelectionSource,
  createInitialSharedSelection,
  createInitialOntoverseSelection,
  sharedSelectionReducer,
  connectionKey,
  sameConnection,
  buildGraphSelectionIndex,
  createEmptyGraphSelectionIndex,
  resolveSelectedCloneNodeIds,
  resolveSelectedCollectionNodeIds,
  resolveSelectedEdgeId,
  getCurrentSharedSelection,
  setCurrentSharedSelection,
  type EntityRef,
  type ConnectionSelection,
  type SharedSelection,
  type SharedSelectionAction,
  type GraphSelectionIndex,
} from "./selection/index";

export { getItemId, findCloneNodes } from "./model/nodeIdentity";

// Canonical graph data model (single source of truth for composing apps).
export { NodeKind, EdgeKind } from "./model/GraphDataModel";
export type {
  GraphData,
  RichGraphData,
  GraphNodeType,
  CollectionNodeType,
  BranchNodeByD3,
  Edge,
  EdgeFromServer,
  EdgeByd3,
  TreeNode,
  BasicItemNode,
  LinkType,
  NodeSelection,
  Size,
} from "./model/GraphDataModel";

export type {
  AppGraphData,
  AppBranchNode,
  AppItemNode,
  AppItemProps,
  AppCollectionProps,
  AppCollectionNode,
} from "./items/app-types";
export { useRichDataStore } from "./items/app-types";
export {
  useSelectStore,
  isModifierMultiSelect,
  syncMultiSelectFromModifierEvent,
} from "./model/store/useSelection";
export { replaceNodeIdWithSolidData } from "./model/replaceIdWithSolidData";
export { appendConnectionAndZoom } from "./graph/connectionRuntime";
export { GRAPH_BACKGROUND_COLOR, navigateToNodes } from "./graph/GraphGridLayout";
export { CONNECTION_SELECTED_COLOR } from "./graph/hierarchy/utils/persistentEdgeInteraction";

export {
  applyGraphRuntimeSettings,
  createDefaultGraphRuntimeSettings,
  readPersistedGraphRuntimeSettings,
  persistGraphRuntimeSettings,
  clearPersistedGraphRuntimeSettings,
  formatGraphRuntimeConfigSnippet,
  setRuntimeRefreshConnectionSelection,
  normalizeGraphRuntimeSettings,
  DEFAULT_ZOOM_WIDGET_GROUPS,
  RUNTIME_SETTINGS_STORAGE_KEY,
  type GraphRuntimeSettings,
  type ZoomLevelRange,
} from "./graph/graphRuntimeSettings";

export { useGraphRuntimeSettingsStore } from "./model/store/graphRuntimeSettingsStore";
export { useConnectionFilterStore } from "./model/store/connectionFilterStore";
export { useLabelVisibilityStore } from "./model/store/labelVisibilityStore";
export {
  collectConnectedNodeIds,
  collectVisibleCollectionIds,
  isNodeVisibleUnderConnectionFilter,
  isCustomConnectionEdgeVisible,
  matchesConnectionTypeFilter,
  matchesConnectionEdgePredicate,
  type ConnectionTypeFilter,
  type ConnectionEdgeInfo,
  type ConnectionEdgePredicate,
} from "./graph/connectionVisibility";

export {
  LABEL_VISIBILITY_MODES,
  applyLabelVisibilityMode,
  labelKindVisible,
  labelVisibilityOptionLabel,
  labelVisibilityOptions,
  type LabelVisibilityMode,
} from "./graph/labelVisibility";

export {
  createOntoverseConfig,
  normalizeConnectionsConfig,
  resolveDirectionality,
  DEFAULT_APP_CONFIG,
  type Config,
  type DeepPartial,
  type ConnectionTypeConfig,
  type ConnectionDirectionality,
  type ConnectionsConfig,
  type SchemaConfig,
  type ApiConfig,
  type FeatureFlags,
  type PermissionsConfig,
  type MessagesConfig,
  type GraphInstanceConfig,
} from "./lib/config";
export {
  ONTOVERSE_CONFIG_MINI,
  ONTOVERSE_CONFIG_SMALL,
  ONTOVERSE_CONFIG_MEDIUM,
  ONTOVERSE_CONFIG_LARGE,
  ONTOVERSE_PRESETS,
  type OntoversePresetName,
} from "./lib/presets";

export {
  SAFE_NEO4J_IDENTIFIER,
  isSafeNeo4jIdentifier,
  assertSafeNeo4jIdentifier,
  validateSchemaIdentifiers,
  resolveConnectionType,
  connectionTypeIdFromRelationship,
  fallbackConnectionType,
  listConnectionTypes,
  type SchemaIdentifierIssue,
  type ResolvedConnectionType,
} from "./lib/schema";

// Typed API clients + connection events (the one source views read/write from).
export {
  CONNECTION_EVENT_NAMES,
  dispatchConnectionEvent,
  onConnectionEvent,
  createConnectionClient,
  createItemsClient,
  type ConnectionEventAction,
  type ConnectionEventDetail,
  type ConnectionClient,
  type ConnectionClientOptions,
  type CreateConnectionInput,
  type UpdateConnectionInput,
  type DeleteConnectionInput,
  type ItemsClient,
  type ItemsClientOptions,
  type FetchGraphOptions,
} from "./connections";

// --- Imperative engine internals consumed by @ontoverse/ui React components ---
export { GRAPH_CONFIG, initGraphConfig } from "./graph/GraphConfig";
export {
  GraphRuntime,
  getOrCreateGraphRuntime,
  retainGraphRuntime,
  releaseGraphRuntime,
} from "./graph/GraphRuntime";
export {
  initGraph,
  destroyGraph,
  markSelectionOnAllGraphs,
  setShowAllOnAllGraphs,
  setConnectionFilterTypesOnAllGraphs,
  setConnectionEdgePredicateOnAllGraphs,
  setLabelVisibilityOnAllGraphs,
} from "./graph/GraphGridLayout";
export { resetMapZoom, setMapZoomLevel } from "./graph/hierarchy/utils/zoomUtils";
export { getActiveRuntime } from "./graph/runtimeBridge";
export { useZoomStore } from "./model/store/zoomStore";

// --- Geo-map marker helpers (framework-free data layer for LeafMap) ---
// Domain-neutral: collect topic items, index/resolve markers, derive
// custom-connection pairs. Projecting items to lat/lng is app-specific.
export {
  normalizeItemId,
  buildGeoMarkerIndex,
  resolveGeoMarker,
  collectGeoMapConnections,
  collectTopicItemsFromGraph,
  collectTopicItems,
  type GeoMapMarker,
  type GeoMapMarkerIndex,
  type GeoMapDirectedConnection,
} from "./maps/geoMapMarkers";

export {
  getZoomVisibilityMarkers,
  getZoomWidgetMarkers,
  formatZoomScale,
  formatZoomScaleValue,
  ZOOM_MARKER_GROUP_LABELS,
  ZOOM_MARKER_GROUP_ORDER,
  type ZoomVisibilityMarker,
  type ZoomVisibilityMarkerGroup,
} from "./graph/zoomLandmarks";
