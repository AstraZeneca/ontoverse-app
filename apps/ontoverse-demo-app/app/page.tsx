'use client';

import { useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  createInitialOntoverseSelection,
  createItemsClient,
  replaceNodeIdWithSolidData,
  useSelectStore,
  type OntoverseGraphData,
  type OntoverseSelection,
} from '@ontoverse/core';
import { LoadingIndicator, OntoverseApp, useFilterPanelStore } from '@ontoverse/ui';
import { ontoverseConfig } from '@/lib/ontoverseConfig';

const DemoShell = dynamic(() => import('@/components/DemoShell'), {
  ssr: false,
  loading: () => <LoadingIndicator label="Loading..." />,
});

const itemsClient = createItemsClient({
  itemsEndpoint: ontoverseConfig.api?.items ?? '/api/items',
  nodeEndpoint: ontoverseConfig.api?.node ?? '/api/graph/node',
});

export default function Home() {
  const [graphData, setGraphData] = useState<OntoverseGraphData | null>(null);
  const [selection, setSelection] = useState<OntoverseSelection>(
    createInitialOntoverseSelection,
  );
  const enableMultiSelect = useSelectStore((state) => state.enableMultiSelect);
  const disableMultiSelect = useSelectStore((state) => state.disableMultiSelect);

  const reload = useCallback(async (useCache = true) => {
    const result = await itemsClient.fetchGraph<{ graphDataResult?: OntoverseGraphData }>({
      useCache,
    });
    const raw = result?.graphDataResult;
    if (!raw) return;
    const treeNode = replaceNodeIdWithSolidData(
      raw.treeNode,
      raw.nodes,
    ) as OntoverseGraphData['treeNode'];
    setGraphData({ ...raw, treeNode });
  }, []);

  useEffect(() => {
    reload(true);
  }, [reload]);

  // Hold Ctrl or Shift to select several nodes at once.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.key === 'Shift') enableMultiSelect();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' || e.key === 'Shift') disableMultiSelect();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [enableMultiSelect, disableMultiSelect]);

  return (
    <OntoverseApp
      config={ontoverseConfig}
      graphData={graphData}
      selection={selection}
      onSelectionChange={setSelection}
      getMultiSelect={() => useSelectStore.getState().multiSelect}
      reloadGraphData={() => reload(false)}
      onShowSelectedOnly={() => useFilterPanelStore.getState().setShowSelectedOnly(true)}
    >
      <DemoShell />
    </OntoverseApp>
  );
}
