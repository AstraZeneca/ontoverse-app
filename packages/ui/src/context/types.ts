import type {
  AppBranchNode,
  BranchNodeByD3,
  Edge,
  SharedSelection,
  SharedSelectionAction,
  ConnectionSelection,
  Config,
  OntoverseGraphData,
  OntoverseSelection,
  SelectionSource,
} from "@ontoverse/core";

export type NodeSelectOptions = {
  /** Keep the node selected instead of toggling it off. */
  forceSelect?: boolean;
  /**
   * Where the click came from. Defaults to GRAPH (highlight only).
   * FILTER zooms the map to the selection, matching a list-row click.
   */
  source?: SelectionSource;
};

export interface OntoverseContextValue {
  graphData: OntoverseGraphData | null;
  /** App-global, id-based shared selection. */
  selection: SharedSelection;
  selectedItemIds: number[];
  /** Resolved: representative node for the last-selected item (for details/connect). */
  lastSelectedItemNode: AppBranchNode | undefined;
  /** Resolved: all clone nodes of every selected item (for clone chips / show-selected). */
  selectedCloneNodes: AppBranchNode[];
  /** Resolved: the last-selected collection node. */
  selectedCollectionNode: AppBranchNode | undefined;
  /** The selected connection, id-based (connectionType + ordered id pair). */
  selectedConnection: ConnectionSelection | undefined;
  /** Layout nodes populated after OntoverseMap initialises D3 pack. */
  richNodes: AppBranchNode[];
  onNodeSelect: (node: BranchNodeByD3, options?: NodeSelectOptions) => void;
  onNodeIdSelect: (nodeId: number, options?: NodeSelectOptions) => void;
  onConnectionSelect: (edge: Edge) => void;
  dispatchSelection: (action: SharedSelectionAction) => void;
  reloadGraphData?: () => Promise<void>;
  /**
   * Optional host hook. Map/graph clicks no longer auto-filter the list;
   * use the funnel control for "selected only".
   */
  onShowSelectedOnly?: () => void;
  /**
   * Optional app slot rendered in the connection details panel, below the
   * type/direction captions. Receives the selection and the connection's
   * app-defined relationship properties (undefined until the edge is loaded).
   */
  renderConnectionDetails?: (args: ConnectionDetailsRenderArgs) => React.ReactNode;
  /**
   * Optional app-defined connection filters (e.g. a creator dropdown, see
   * `ConnectionFilterPill`), rendered beside the connection-type selector
   * whenever the active visualization supports connection filtering.
   */
  connectionFilterExtras?: React.ReactNode;
  /**
   * Optional per-connection permission for edit/delete, given the stored
   * properties of a direction of the connection (undefined when the loaded
   * data has none, e.g. untracked or just-created edges). Called for each
   * stored direction; the buttons show only if every call returns true.
   * UI only — the server must enforce the same rule (see the server package's
   * `canModifyConnection`).
   */
  canModifyConnection?: (args: ConnectionDetailsRenderArgs) => boolean;
}

/** Arguments for {@link OntoverseAppProps.renderConnectionDetails}. */
export interface ConnectionDetailsRenderArgs {
  connection: ConnectionSelection;
  properties: Record<string, unknown> | undefined;
}

export interface OntoverseAppProps {
  /**
   * Resolved app config, built via `createOntoverseConfig(preset, overrides)`.
   * Must be a stable reference (create it once, e.g. at module scope) -
   * every time this reference changes, the graph config singleton and the
   * runtime settings store are re-initialized from it.
   */
  config: Config;
  graphData: OntoverseGraphData | null;
  selection: OntoverseSelection;
  onSelectionChange: (next: OntoverseSelection) => void;
  /** Returns whether shift/control multi-select is active. */
  getMultiSelect?: () => boolean;
  reloadGraphData?: () => Promise<void>;
  /** Called when a visualization selects an item or connection (not a collection). */
  onShowSelectedOnly?: () => void;
  /**
   * Optional app slot rendered in the connection details panel, below the
   * type/direction captions. Receives the selection and the connection's
   * app-defined relationship properties (undefined until the edge is loaded).
   */
  renderConnectionDetails?: (args: ConnectionDetailsRenderArgs) => React.ReactNode;
  /**
   * Optional app-defined connection filters (e.g. a creator dropdown, see
   * `ConnectionFilterPill`), rendered beside the connection-type selector
   * whenever the active visualization supports connection filtering.
   */
  connectionFilterExtras?: React.ReactNode;
  /**
   * Optional per-connection permission for edit/delete, given the stored
   * properties of a direction of the connection (undefined when the loaded
   * data has none, e.g. untracked or just-created edges). Called for each
   * stored direction; the buttons show only if every call returns true.
   * UI only — the server must enforce the same rule (see the server package's
   * `canModifyConnection`).
   */
  canModifyConnection?: (args: ConnectionDetailsRenderArgs) => boolean;
  children: React.ReactNode;
}
