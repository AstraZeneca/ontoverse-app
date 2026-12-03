"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  createInitialOntoverseSelection,
  createItemsClient,
  replaceNodeIdWithSolidData,
  useSelectStore,
  type OntoverseGraphData,
  type OntoverseSelection,
} from "@ontoverse/core";
import { LoadingIndicator, OntoverseApp, useFilterPanelStore } from "@ontoverse/ui";
import { starterConfig } from "@/lib/starterConfig";
import StarterShell from "@/components/StarterShell";

const StarterComposer = dynamic(() => import("@/components/StarterComposer"), {
  ssr: false,
  loading: () => <LoadingIndicator label="Loading visualizations…" />,
});

const itemsClient = createItemsClient({
  itemsEndpoint: starterConfig.api?.items ?? "/api/items",
  nodeEndpoint: starterConfig.api?.node ?? "/api/graph/node",
});

/** Load the graph payload and hydrate the tree with solid node data. */
function useGraphData() {
  const [graphData, setGraphData] = useState<OntoverseGraphData | null>(null);

  const reload = useCallback(async (useCache = true) => {
    const result = await itemsClient.fetchGraph<{
      graphDataResult?: OntoverseGraphData;
    }>({ useCache });
    const raw = result?.graphDataResult;
    if (!raw) return;
    const treeNode = replaceNodeIdWithSolidData(
      raw.treeNode,
      raw.nodes,
    ) as OntoverseGraphData["treeNode"];
    setGraphData({ ...raw, treeNode });
  }, []);

  useEffect(() => {
    reload(true);
  }, [reload]);

  return { graphData, reload: () => reload(false) };
}

function HomeInner() {
  const { graphData, reload } = useGraphData();
  const [selection, setSelection] = useState<OntoverseSelection>(
    createInitialOntoverseSelection,
  );

  return (
    <OntoverseApp
      config={starterConfig}
      graphData={graphData}
      selection={selection}
      onSelectionChange={setSelection}
      getMultiSelect={() => useSelectStore.getState().multiSelect}
      reloadGraphData={reload}
      onShowSelectedOnly={() =>
        useFilterPanelStore.getState().setShowSelectedOnly(true)
      }
    >
      <StarterShell>
        {(drawerOpen) => <StarterComposer drawerOpen={drawerOpen} />}
      </StarterShell>
    </OntoverseApp>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingIndicator label="Loading…" />}>
      <HomeInner />
    </Suspense>
  );
}
