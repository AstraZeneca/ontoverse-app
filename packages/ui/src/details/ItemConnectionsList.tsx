"use client";

import { useCallback, useMemo } from "react";
import ArrowBackIconRaw from "@mui/icons-material/ArrowBack";
import ArrowForwardIconRaw from "@mui/icons-material/ArrowForward";
import CompareArrowsIconRaw from "@mui/icons-material/CompareArrows";
import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import {
  listConnectionTypes,
  resolveConnectionType,
  useRichDataStore,
  type ConnectionSelection,
  type GraphNodeType,
} from "@ontoverse/core";
import {
  useOntoverseConfig,
  useOntoverseContext,
} from "../context/OntoverseContext";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";
import { useConnectionText } from "../i18n/connectionText";
import { collectItemConnections, type ItemConnection } from "./itemConnections";
import { usePendingConnectionEdges } from "./pendingConnections";

const ArrowBackIcon = resolveMuiIcon(ArrowBackIconRaw);
const ArrowForwardIcon = resolveMuiIcon(ArrowForwardIconRaw);
const CompareArrowsIcon = resolveMuiIcon(CompareArrowsIconRaw);

const DIRECTION_ICON = {
  outgoing: ArrowForwardIcon,
  incoming: ArrowBackIcon,
  both: CompareArrowsIcon,
};

export interface ItemConnectionsListProps {
  node: GraphNodeType;
  entityKind?: "item" | "collection";
  embedded?: boolean;
}

function nodeLabel(
  nodeId: number,
  nodes: ReturnType<typeof useRichDataStore.getState>["nodes"],
  fallback: string,
): string {
  const node = nodes.find((candidate) => candidate.data.id === nodeId);
  if (!node) return fallback;
  return node.data.label?.trim() || node.data.title || fallback;
}

/** List of custom connections touching a selected item. */
export function ItemConnectionsList({
  node,
  entityKind = "item",
  embedded = true,
}: Readonly<ItemConnectionsListProps>) {
  const t = useT();
  const conn = useConnectionText();
  const config = useOntoverseConfig();
  const {
    graphData,
    selectedConnection,
    dispatchSelection,
  } = useOntoverseContext();
  const richNodes = useRichDataStore((state) => state.nodes);
  const defaultType = resolveConnectionType(config.connections)?.id ?? "";
  const pendingEdges = usePendingConnectionEdges();
  const connections = useMemo(
    () =>
      collectItemConnections(
        node,
        graphData,
        richNodes,
        defaultType,
        pendingEdges,
      ),
    [node, graphData, richNodes, defaultType, pendingEdges],
  );
  const configuredTypes = listConnectionTypes(config.connections);
  const directionLabel = {
    outgoing: t("directionOutgoing"),
    incoming: t("directionIncoming"),
    both: t("directionBidirectionalShort"),
  };

  const groups = useMemo(() => {
    const ids = new Set([
      ...configuredTypes.map(({ id }) => id),
      ...connections.map((connection) => connection.connectionType),
    ]);
    return [...ids]
      .map((id) => {
        const configured = configuredTypes.find((entry) => entry.id === id);
        return {
          id,
          label: configured
            ? conn.of(configured).label
            : conn.label(id, id || t("connectionFallback")),
          color: configured?.type.selectedColor,
          connections: connections.filter(
            (connection) => connection.connectionType === id,
          ),
        };
      })
      .filter((group) => group.connections.length > 0);
  }, [configuredTypes, connections, conn, t]);

  const handleClick = useCallback(
    (connection: ItemConnection) => {
      const selection: ConnectionSelection = {
        connectionType: connection.connectionType,
        sourceId: connection.sourceId,
        targetId: connection.targetId,
      };
      dispatchSelection({
        type: "TOGGLE_CONNECTION",
        connection: selection,
        preserveEntitySelection: true,
      });
    },
    [dispatchSelection],
  );

  if (connections.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.8rem" }}>
        {entityKind === "collection"
          ? t("noConnectionsForCollection")
          : t("noConnectionsForItem")}
      </Typography>
    );
  }

  return (
    <>
      {groups.map((group) => (
        <section key={group.id}>
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={600}
            sx={{ mb: 0.5, display: "flex", alignItems: "center", gap: 0.75 }}
          >
            {/* Same colour the type's lines are drawn in on the graph. */}
            {group.color ? (
              <Box
                component="span"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: group.color,
                  flex: "0 0 auto",
                }}
              />
            ) : null}
            {t("connectionGroupLinks", {
              label: group.label,
              count: group.connections.length,
            })}
          </Typography>
          <List dense disablePadding sx={{ mb: embedded ? 0.5 : 1 }}>
            {group.connections.map((connection) => {
              const DirectionIcon = DIRECTION_ICON[connection.direction];
              const sameEndpoints =
                selectedConnection?.sourceId === connection.sourceId &&
                selectedConnection?.targetId === connection.targetId;
              // A bidirectional row stands for both edges, so it stays selected
              // whichever of the two the selection names.
              const reversedEndpoints =
                connection.direction === "both" &&
                selectedConnection?.sourceId === connection.targetId &&
                selectedConnection?.targetId === connection.sourceId;
              const selected =
                selectedConnection?.connectionType ===
                  connection.connectionType &&
                (sameEndpoints || reversedEndpoints);
              return (
                <ListItemButton
                  key={`${connection.connectionType}:${connection.sourceId}-${connection.targetId}`}
                  selected={selected}
                  onClick={() => handleClick(connection)}
                  sx={{ borderRadius: 1, mb: 0.5, py: embedded ? 0.35 : undefined }}
                >
                  {DirectionIcon ? (
                    <DirectionIcon fontSize="small" sx={{ mr: 1, opacity: 0.7 }} />
                  ) : null}
                  <ListItemText
                    primary={nodeLabel(
                      connection.otherNodeId,
                      richNodes,
                      t("nodeFallback", { id: connection.otherNodeId }),
                    )}
                    secondary={directionLabel[connection.direction]}
                    primaryTypographyProps={{ variant: "body2" }}
                    secondaryTypographyProps={{ variant: "caption" }}
                  />
                </ListItemButton>
              );
            })}
          </List>
        </section>
      ))}
    </>
  );
}

