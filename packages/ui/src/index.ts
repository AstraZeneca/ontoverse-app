/**
 * `@ontoverse/ui` — the React presentation layer for Ontoverse.
 *
 * All React/MUI components live here (OntoverseApp, OntoverseMap, maps, the
 * visualization stack, panels). Depends on `@ontoverse/core` for domain-neutral
 * logic/types/engine; never the other way around.
 */
export { LoadingIndicator, type LoadingIndicatorProps } from "./components/LoadingIndicator";
export {
  GuideArrow,
  type GuideArrowProps,
  type GuideArrowAnchor,
} from "./components/GuideArrow";

// --- App context / provider ---
export {
  OntoverseApp,
  useOntoverseContext,
  useOntoverseConfig,
} from "./context/OntoverseContext";
export type {
  OntoverseAppProps,
  OntoverseContextValue,
  ConnectionDetailsRenderArgs,
} from "./context/types";

// --- Per-graph runtime context ---
export {
  GraphRuntimeProvider,
  useGraphRuntime,
  useOptionalGraphRuntime,
} from "./context/GraphRuntimeContext";

// --- Layout chrome (theme-driven top bar, main container, auto-split right drawer) ---
export { DRAWER_WIDTH } from "./layout/constants";
export { AppBar, CONNECT_BUTTON_ELEMENT_ID, type AppBarProps } from "./layout/AppBar";
export {
  APP_BAR_COMPACT,
  APP_BAR_CONTAINER_NAME,
  APP_BAR_NARROW,
} from "./layout/appBarContainer";
export {
  LocaleProvider,
  LocaleSwitcher,
  LocaleFlag,
  useLocale,
  useT,
  translate,
  LOCALES,
  DEFAULT_LOCALE,
  LOCALE_NATIVE_NAMES,
} from "./i18n";
export type { Locale, MessageKey, TranslateFn } from "./i18n";
export {
  AppMainContainer,
  type AppMainContainerProps,
} from "./layout/AppMainContainer";
export { RightDrawer, type RightDrawerProps } from "./layout/RightDrawer";
export { SidePanel, type SidePanelProps } from "./layout/SidePanel";

// --- Modals + config-mode settings panel ---
export { ConnectModal, type ConnectModalProps } from "./modals/ConnectModal";
export {
  EditConnectionModal,
  type EditConnectionModalProps,
} from "./modals/EditConnectionModal";
export {
  WelcomeModal,
  type WelcomeModalProps,
  type WelcomeStep,
} from "./modals/WelcomeModal";
export { ConfigPanel, type ConfigPanelProps } from "./config/ConfigPanel";

// --- Details panels (generic chrome + registry override) ---
export { DetailsPanel, type DetailsPanelProps } from "./details/DetailsPanel";
export {
  ItemConnectionsList,
  type ItemConnectionsListProps,
} from "./details/ItemConnectionsList";
export {
  collectItemConnections,
  collectItemNodeIds,
  type ItemConnection,
} from "./details/itemConnections";
export {
  useConnectableNodes,
  connectableNodeLabel,
  type ConnectableOption,
} from "./details/useConnectableNodes";
export {
  ConnectableNodePicker,
  type ConnectableNodePickerProps,
} from "./details/ConnectableNodePicker";
export {
  ConnectionPreview,
  type ConnectionPreviewProps,
  type ConnectionPreviewEndpoint,
} from "./details/ConnectionPreview";
export {
  ConnectionEndpointsForm,
  type ConnectionEndpointsFormProps,
} from "./details/ConnectionEndpointsForm";
export {
  ConnectionTypePicker,
  type ConnectionTypePickerProps,
} from "./details/ConnectionTypePicker";
export {
  initialDirection,
  directionForType,
  canSelectDirection,
  canSelectBothWays,
  isBidirectional,
  previewOrder,
  resolveConnectionEnds,
  type ConnectionDirection,
  type ConnectionDirectionality,
  type ResolvedConnectionEnds,
} from "./details/connectionDirection";
export { ItemDetailsPanel, type ItemDetailsPanelProps } from "./details/ItemDetailsPanel";
export {
  CollectionDetailsPanel,
  type CollectionDetailsPanelProps,
} from "./details/CollectionDetailsPanel";
export {
  ConnectionDetailsPanel,
  type ConnectionDetailsPanelProps,
} from "./details/ConnectionDetailsPanel";
export {
  resolveDetailDefinition,
  type DetailDefinition,
} from "./details/registry";
export {
  GenericDetailsBody,
  DEFAULT_ITEM_DETAIL_DEFINITION,
} from "./details/GenericDetailsBody";
export { DetailSection } from "./details/DetailSection";
export { DetailFieldList, type DetailField } from "./details/DetailFieldList";
export {
  collectDisplayProps,
  humanizeKey,
  type DisplayField,
  type CollectDisplayPropsOptions,
} from "./details/displayProps";
export {
  graphHasAnyConnection,
  graphHasConnectionEdge,
} from "./details/graphConnections";
export { useConnectionClient, useItemsClient } from "./details/useApiClients";

export { Filter, DEFAULT_SORT_OPTIONS, type FilterProps } from "./filter/Filter";
export { SearchField, type SearchFieldProps, type SearchFilterChip } from "./filter/SearchField";
export { SortDropdown, type SortDropdownProps } from "./filter/SortDropdown";
export { FilterIndicator, type FilterIndicatorProps } from "./filter/FilterIndicator";
export {
  DefaultItemRow,
  ITEM_LIST_ROW_HEIGHT,
  getSelectedItemSurfaceBg,
} from "./filter/DefaultItemRow";
export { useFilterPanelStore, type FilterPanelStore } from "./filter/filterPanelStore";
export type { SortOption, FilterRowProps } from "./filter/filterTypes";
export {
  byStringField,
  byNumberField,
  sortItems,
  defaultMatchesQuery,
  matchesQueryByFields,
  getNodeField,
  collectItemIdsUnderCollection,
  filterByCollection,
  collectConnectedItemIds,
  filterByConnectionVisibility,
  type Comparator,
  type SortDirection,
} from "./filter/filterLogic";

// --- Multi-graph app-shell state (drawer/modals/connect dialog/config mode/active graph) ---
export { AppShellProvider, useAppShell } from "./appshell/AppShellContext";
export {
  readConfigFlagFromSearch,
  useConfigQueryFlag,
} from "./appshell/configMode";
export {
  shouldAutoOpenDrawer,
  buildConnectionDialogState,
  CLOSED_CONNECTION_DIALOG,
  type SelectionPresence,
  type ConnectionDialogContext,
} from "./appshell/appShellLogic";
export type {
  AppShellValue,
  AppShellProviderProps,
  ConnectionDialogState,
} from "./appshell/types";

// --- Visualization stack + toggles ---
export {
  VisualisationStack,
  useVisualisationStack,
  VisualizationActiveContext,
  useVisualizationActive,
} from "./visualizations/VisualisationStack";
export {
  VisualisationStackToggle,
  VIZ_MODE_TOGGLE_PORTAL_ID,
} from "./visualizations/VisualisationStackToggle";
export {
  ConnectionTypeFilter,
  ConnectionVisibilityToggle,
  CONNECTION_TYPE_FILTER_PORTAL_ID,
  CONNECTION_VISIBILITY_TOGGLE_PORTAL_ID,
} from "./visualizations/ConnectionFilterToggle";
export {
  LabelVisibilityToggle,
  LABEL_VISIBILITY_TOGGLE_PORTAL_ID,
} from "./visualizations/LabelVisibilityToggle";
export { default as ZoomWidget } from "./visualizations/ZoomWidget";

// --- Visualizations ---
export { OntoverseMap } from "./visualizations/OntoverseMap";
export type {
  OntoverseMapProps,
  ZoomTransform,
  ZoomUrlUpdater,
} from "./visualizations/OntoverseMap";

export { LeafMap } from "./visualizations/LeafMap";
export type {
  LeafMapProps,
  LeafMapRenderProps,
  MarkerResolver,
  GeoMapDirectedConnection,
} from "./visualizations/LeafMap";

export { FolderTreeView } from "./visualizations/FolderTreeView";
export type { FolderTreeViewProps } from "./visualizations/FolderTreeView";

export type { GeoLeafletMapProps } from "./maps/GeoLeafletMap";

// --- Visualization prop/context types (for composing custom viz layers) ---
export type {
  VisualizationId,
  VisualizationChildProps,
  VisualizationRenderProps,
  VisualisationStackContextValue,
} from "./visualizations/types";

export {
  ConnectionFilterPill,
  type ConnectionFilterOption,
  type ConnectionFilterPillProps,
} from "./visualizations/ConnectionFilterPill";
