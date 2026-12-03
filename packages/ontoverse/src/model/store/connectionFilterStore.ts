import { create } from "zustand";
import type { BranchNodeByD3, GraphData } from "@/model/GraphDataModel";
import {
  collectConnectedNodeIds,
  collectVisibleCollectionIds,
  type ConnectionEdgePredicate,
} from "@/components/graphs/connectionVisibility";

type ConnectionFilterStore = {
  /** When true, every leaf and collection is shown. When false, only connected nodes and relevant collections. */
  showAll: boolean;
  /** Connection types the view is restricted to; empty means all of them. */
  connectionTypes: string[];
  /** App-supplied extra edge filter (e.g. by creator); null means none. */
  edgePredicate: ConnectionEdgePredicate | null;
  connectedNodeIds: Set<number>;
  visibleCollectionIds: Set<number>;
  setShowAll: (showAll: boolean) => void;
  updateFromGraphData: (
    graphData: GraphData | null | undefined,
    connectionTypes?: string[],
  ) => void;
  updateFromPackGraph: (
    graphData: GraphData | null | undefined,
    descendants: BranchNodeByD3[],
    connectionTypes?: string[],
  ) => void;
};

export const useConnectionFilterStore = create<ConnectionFilterStore>((set, get) => ({
  showAll: false,
  connectionTypes: [],
  edgePredicate: null,
  connectedNodeIds: new Set<number>(),
  visibleCollectionIds: new Set<number>(),

  setShowAll: (showAll) => set({ showAll }),

  updateFromGraphData: (graphData, connectionTypes = get().connectionTypes) => {
    set({
      connectionTypes,
      connectedNodeIds: collectConnectedNodeIds(
        graphData,
        connectionTypes,
        get().edgePredicate,
      ),
    });
  },

  updateFromPackGraph: (
    graphData,
    descendants,
    connectionTypes = get().connectionTypes,
  ) => {
    const connectedNodeIds = collectConnectedNodeIds(
      graphData,
      connectionTypes,
      get().edgePredicate,
    );
    set({
      connectionTypes,
      connectedNodeIds,
      visibleCollectionIds: collectVisibleCollectionIds(descendants, connectedNodeIds),
    });
  },
}));

export type { ConnectionFilterStore };
