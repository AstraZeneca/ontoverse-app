import type { BranchNodeByD3 } from "@/model/GraphDataModel";

/**
 * Graph-local selection rendering input.
 *
 * The app-level selection model is id-based ({@link ../../selection/sharedSelection}).
 * Each graph resolves those ids into ITS OWN local D3 nodes/edges and hands the
 * result here for the imperative renderer. These types intentionally reference
 * `BranchNodeByD3` because they are graph-local rendering inputs, not the shared
 * app selection API (which is D3-free).
 */

/** Where a selection pass originated, used to decide clone-line rendering. */
export enum SelectionSource {
  FILTER_PANEL = "FILTER_PANEL",
  GRAPH = "GRAPH",
}

/** A directed connection selected on a graph, resolved to this graph's local edge. */
export interface SelectedConnection {
  edgeId: number;
  connectionType?: string;
  sourceId: number;
  targetId: number;
}

/** Per-graph, D3-node-resolved selection consumed by `HierarchyGraph.setSelection`. */
export interface NodesSelection {
  /** The last-selected item's representative node in THIS graph. */
  lastSelectedNodeData: BranchNodeByD3 | undefined;
  /** All clones of the last-selected item in THIS graph. */
  lastSelectedNodeClones: BranchNodeByD3[];
  /** All selected nodes (all clones of all selected items) in THIS graph. */
  clonesSelection: BranchNodeByD3[];
  selectedConnection: SelectedConnection | undefined;
  selectionSource: SelectionSource;
}

/** An empty per-graph render selection. */
export const emptyNodesSelection = (): NodesSelection => ({
  lastSelectedNodeData: undefined,
  lastSelectedNodeClones: [],
  clonesSelection: [],
  selectedConnection: undefined,
  selectionSource: SelectionSource.GRAPH,
});
