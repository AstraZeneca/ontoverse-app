"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  useRichDataStore,
  NodeKind,
  getItemId,
  SelectionSource,
  sharedSelectionReducer,
  setCurrentSharedSelection,
  initGraphConfig,
  createDefaultGraphRuntimeSettings,
  useGraphRuntimeSettingsStore,
  getActiveRuntime,
  markSelectionOnAllGraphs,
  useSelectStore,
  type AppBranchNode,
  type BranchNodeByD3,
  type Edge,
  type SharedSelectionAction,
  type Config,
} from "@ontoverse/core";
import type {
  NodeSelectOptions,
  OntoverseAppProps,
  OntoverseContextValue,
} from "./types";
import { clearPendingConnections } from "../details/pendingConnections";
import { LocaleProvider } from "../i18n/LocaleContext";

const OntoverseContext = createContext<OntoverseContextValue | null>(null);
const OntoverseConfigContext = createContext<Config | null>(null);

export function OntoverseApp({
  config,
  graphData,
  selection,
  onSelectionChange,
  getMultiSelect,
  reloadGraphData,
  onShowSelectedOnly,
  renderConnectionDetails,
  connectionFilterExtras,
  canModifyConnection,
  children,
}: Readonly<OntoverseAppProps>) {
  // Populate the mutable GRAPH_CONFIG singleton (read by D3/imperative code)
  // synchronously during render, before the graph canvas children mount.
  const appliedConfigRef = useRef<Config | null>(null);
  if (appliedConfigRef.current !== config) {
    appliedConfigRef.current = config;
    initGraphConfig(config);
    useGraphRuntimeSettingsStore
      .getState()
      .setSettings(createDefaultGraphRuntimeSettings(), { persist: false });
  }

  const richNodes = useRichDataStore((state) => state.nodes) as AppBranchNode[];
  const collectionNodes = useRichDataStore(
    (state) => state.collectionNodes,
  ) as AppBranchNode[];

  // Freshly loaded graph data already holds every connection, so the locally
  // remembered ones are no longer needed (and would double up).
  useEffect(() => {
    clearPendingConnections();
  }, [graphData]);

  const selectionRef = useRef(selection);
  selectionRef.current = selection;
  // Keep the app-level holder in sync so the imperative engine can read the
  // current selection outside React (e.g. collection highlight on zoom).
  setCurrentSharedSelection(selection);

  const dispatchSelection = useCallback(
    (action: SharedSelectionAction) => {
      const next = sharedSelectionReducer(selectionRef.current, action);
      onSelectionChange(next);
      // Apply immediately so map highlighting does not wait on a React effect
      // (and so it still runs if the map layer is not the active visualisation).
      markSelectionOnAllGraphs(next);
    },
    [onSelectionChange],
  );

  useEffect(() => {
    const disableMultiSelect = () =>
      useSelectStore.getState().disableMultiSelect();
    window.addEventListener("blur", disableMultiSelect);
    return () => window.removeEventListener("blur", disableMultiSelect);
  }, []);

  const onNodeSelect = useCallback(
    (targetNode: BranchNodeByD3, options?: NodeSelectOptions) => {
      const multiSelect = getMultiSelect?.() ?? false;
      const origin = {
        originGraphId: getActiveRuntime()?.graphId,
        originNodeId: targetNode.data.id,
      };
      const isCollection = targetNode.data.typeNumber === NodeKind.Collection;
      const forceSelect = options?.forceSelect;
      const source = options?.source ?? SelectionSource.GRAPH;
      const action: SharedSelectionAction = isCollection
        ? {
            type: "TOGGLE_COLLECTION",
            collectionId: targetNode.data.id,
            source,
            multiSelect,
            origin,
            forceSelect,
          }
        : {
            type: "TOGGLE_ITEM",
            itemId: getItemId(targetNode),
            source,
            multiSelect,
            origin,
            forceSelect,
          };
      dispatchSelection(action);
    },
    [dispatchSelection, getMultiSelect],
  );

  const onNodeIdSelect = useCallback(
    (nodeId: number, options?: NodeSelectOptions) => {
      const target = useRichDataStore
        .getState()
        .nodes.find((n) => n.data.id === nodeId);
      if (!target) return;
      onNodeSelect(target as BranchNodeByD3, options);
    },
    [onNodeSelect],
  );

  const onConnectionSelect = useCallback(
    (edge: Edge) => {
      dispatchSelection({
        type: "TOGGLE_CONNECTION",
        connection: {
          connectionType: edge.connectionType ?? String(edge.type),
          sourceId: edge.source.data.id,
          targetId: edge.target.data.id,
        },
        source: SelectionSource.GRAPH,
      });
    },
    [dispatchSelection],
  );

  const lastSelected = selection.lastSelected;

  const lastSelectedItemNode = useMemo(() => {
    if (lastSelected?.kind !== "item") return undefined;
    return richNodes.find((n) => getItemId(n) === lastSelected.itemId);
  }, [lastSelected, richNodes]);

  const selectedCloneNodes = useMemo(() => {
    if (selection.itemIds.length === 0) return [];
    const set = new Set(selection.itemIds);
    return richNodes.filter((n) => set.has(getItemId(n)));
  }, [selection.itemIds, richNodes]);

  const selectedCollectionNode = useMemo(() => {
    if (lastSelected?.kind !== "collection") return undefined;
    return collectionNodes.find((n) => n.data.id === lastSelected.collectionId);
  }, [lastSelected, collectionNodes]);

  const value = useMemo<OntoverseContextValue>(
    () => ({
      graphData,
      selection,
      selectedItemIds: selection.itemIds,
      lastSelectedItemNode,
      selectedCloneNodes,
      selectedCollectionNode,
      selectedConnection: selection.connection,
      richNodes,
      onNodeSelect,
      onNodeIdSelect,
      onConnectionSelect,
      dispatchSelection,
      reloadGraphData,
      onShowSelectedOnly,
      renderConnectionDetails,
      connectionFilterExtras,
      canModifyConnection,
    }),
    [
      graphData,
      selection,
      lastSelectedItemNode,
      selectedCloneNodes,
      selectedCollectionNode,
      richNodes,
      onNodeSelect,
      onNodeIdSelect,
      onConnectionSelect,
      dispatchSelection,
      reloadGraphData,
      onShowSelectedOnly,
      renderConnectionDetails,
      connectionFilterExtras,
      canModifyConnection,
    ],
  );

  return (
    <OntoverseConfigContext.Provider value={config}>
      <LocaleProvider labels={config.labels} messages={config.i18n}>
        <OntoverseContext.Provider value={value}>{children}</OntoverseContext.Provider>
      </LocaleProvider>
    </OntoverseConfigContext.Provider>
  );
}

export function useOntoverseContext(): OntoverseContextValue {
  const ctx = useContext(OntoverseContext);
  if (!ctx) {
    throw new Error("useOntoverseContext must be used within OntoverseApp");
  }
  return ctx;
}

/** Reactive access to the resolved `Config` passed to `<OntoverseApp config=...>`. */
export function useOntoverseConfig(): Config {
  const ctx = useContext(OntoverseConfigContext);
  if (!ctx) {
    throw new Error("useOntoverseConfig must be used within OntoverseApp");
  }
  return ctx;
}
