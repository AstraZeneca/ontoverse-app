"use client";

import { useMemo } from "react";
import {
  createConnectionClient,
  createItemsClient,
  type ConnectionClient,
  type ItemsClient,
} from "@ontoverse/core";
import { useOntoverseConfig } from "../context/OntoverseContext";

const DEFAULT_API = {
  items: "/api/items",
  node: "/api/graph/node",
  connection: "/api/graph/connection",
};

/** Typed connection client built from the resolved config (endpoints + types). */
export function useConnectionClient(): ConnectionClient {
  const config = useOntoverseConfig();
  return useMemo(
    () =>
      createConnectionClient({
        endpoint: config.api?.connection ?? DEFAULT_API.connection,
        connections: config.connections,
      }),
    [config],
  );
}

/** Typed items client built from the resolved config (items + node endpoints). */
export function useItemsClient(): ItemsClient {
  const config = useOntoverseConfig();
  return useMemo(
    () =>
      createItemsClient({
        itemsEndpoint: config.api?.items ?? DEFAULT_API.items,
        nodeEndpoint: config.api?.node ?? DEFAULT_API.node,
      }),
    [config],
  );
}
