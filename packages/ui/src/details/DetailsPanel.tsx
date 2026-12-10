"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import type { GraphNodeType } from "@ontoverse/core";
import {
  useOntoverseConfig,
  useOntoverseContext,
} from "../context/OntoverseContext";
import { ItemDetailsPanel } from "./ItemDetailsPanel";
import { CollectionDetailsPanel } from "./CollectionDetailsPanel";
import { ConnectionDetailsPanel } from "./ConnectionDetailsPanel";
import type { DetailDefinition } from "./registry";
import { ItemConnectionsList } from "./ItemConnectionsList";
import { useT } from "../i18n/LocaleContext";

export interface DetailsPanelProps {
  /** Item-kind renderers (a generic catch-all is always appended). */
  itemDefinitions?: DetailDefinition[];
  /** Custom connections footer for the selected item (e.g. a connections list). */
  renderConnectionsFooter?: (node: GraphNodeType) => ReactNode;
  /** Rendered when nothing (item/collection/connection) is selected. */
  emptyState?: ReactNode;
}

/**
 * Selection-driven details view: renders the item panel for a selected item
 * (with the selected connection embedded in its footer), the collection panel
 * for a selected collection, the connection panel for a bare selected
 * connection, or an empty state. All content comes from the app-global shared
 * selection via the Ontoverse context.
 */
export function DetailsPanel({
  itemDefinitions,
  renderConnectionsFooter,
  emptyState = null,
}: Readonly<DetailsPanelProps>) {
  const { lastSelectedItemNode, selectedCollectionNode, selectedConnection } =
    useOntoverseContext();
  const config = useOntoverseConfig();
  const showConnectionList =
    (config.features?.connectionList ?? true) &&
    Object.keys(config.connections?.types ?? {}).length > 0;
  const t = useT();

  const connectionsFooter = (
    node: GraphNodeType,
    entityKind: "item" | "collection",
    extra?: ReactNode,
  ) => (
    <Box
      sx={{
        flexShrink: 0,
        borderTop: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
        px: 2,
        py: 1,
      }}
    >
      <Typography variant="overline" sx={{ fontWeight: 700, letterSpacing: "0.06em" }}>
        {t("connectionsHeading")}
      </Typography>
      {selectedConnection ? (
        <>
          <ConnectionDetailsPanel connection={selectedConnection} embedded />
          <Divider sx={{ my: 1 }} />
        </>
      ) : null}
      {showConnectionList ? (
        <ItemConnectionsList node={node} entityKind={entityKind} />
      ) : null}
      {extra}
    </Box>
  );

  if (lastSelectedItemNode) {
    const node = lastSelectedItemNode.data as GraphNodeType;
    return (
      <ItemDetailsPanel
        node={node}
        definitions={itemDefinitions}
        connectionsFooter={
          selectedConnection || showConnectionList || renderConnectionsFooter
            ? connectionsFooter(node, "item", renderConnectionsFooter?.(node))
            : null
        }
      />
    );
  }

  if (selectedCollectionNode) {
    // Collections carry connections only where they are connectable, which is
    // the same flag that makes them selectable in the first place.
    const showFooter =
      config.graph.clickableCollections && (selectedConnection || showConnectionList);
    return (
      <CollectionDetailsPanel
        node={selectedCollectionNode}
        connectionsFooter={
          showFooter
            ? connectionsFooter(
                selectedCollectionNode.data as GraphNodeType,
                "collection",
              )
            : null
        }
      />
    );
  }

  if (selectedConnection) {
    return <ConnectionDetailsPanel connection={selectedConnection} />;
  }

  return <>{emptyState}</>;
}
