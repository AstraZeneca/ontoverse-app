"use client";

import { useCallback, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import CloseIcon from "@mui/icons-material/Close";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import {
  CONNECTION_SELECTED_COLOR,
  resolveConnectionType,
  SelectionSource,
  useRichDataStore,
  type BranchNodeByD3,
  type ConnectionSelection,
} from "@ontoverse/core";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useOntoverseConfig, useOntoverseContext } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";
import { useConnectionText } from "../i18n/connectionText";
import { EditConnectionModal } from "../modals/EditConnectionModal";
import { useConnectionClient } from "./useApiClients";
import {
  findConnectionEdgeProperties,
  graphHasConnectionEdge,
} from "./graphConnections";
import { usePendingConnectionEdges } from "./pendingConnections";
import {
  ConnectionPreview,
  type ConnectionPreviewEndpoint,
} from "./ConnectionPreview";
import {
  connectableNodeLabel,
  useConnectableNodes,
  type ConnectableOption,
} from "./useConnectableNodes";

const ArrowForward = resolveMuiIcon(ArrowForwardIcon);
const CompareArrows = resolveMuiIcon(CompareArrowsIcon);
const Close = resolveMuiIcon(CloseIcon);
const DeleteOutline = resolveMuiIcon(DeleteOutlineIcon);
const EditOutlined = resolveMuiIcon(EditOutlinedIcon);

type AnyNode = BranchNodeByD3<unknown, unknown>;

function nodeLabel(nodeId: number, nodes: AnyNode[], fallback: string): string {
  const node = nodes.find((n) => n.data.id === nodeId);
  return node ? connectableNodeLabel(node) : fallback;
}

/** One end of the preview, with its hierarchy path when the node offers one. */
function previewEndpoint(
  nodeId: number,
  label: string,
  options: ConnectableOption[],
): ConnectionPreviewEndpoint {
  const option = options.find((o) => o.id === nodeId);
  return { label: option?.label ?? label, context: option?.context };
}

function EndpointChip({
  label,
  nodeId,
  onSelect,
}: Readonly<{
  label: string;
  nodeId: number;
  onSelect: (nodeId: number) => void;
}>) {
  const t = useT();
  return (
    <Tooltip title={t("selectEndpoint", { label })}>
      <Chip
        label={label}
        size="small"
        variant="outlined"
        clickable
        onClick={() => onSelect(nodeId)}
        aria-label={t("selectEndpoint", { label })}
      />
    </Tooltip>
  );
}

export interface ConnectionDetailsPanelProps {
  connection: ConnectionSelection;
  embedded?: boolean;
}

/**
 * Generic details view for a selected connection. Shows the source→target chips
 * (clicking a chip selects that node and zooms the map to it, like a list click)
 * + type label (from config),
 * and — gated by the connection type's capabilities + config permissions — opens
 * the edit and delete dialogs, which are backed by the config-driven connection
 * client (emits typed ontoverse:connection-* events).
 */
export function ConnectionDetailsPanel({
  connection,
  embedded = false,
}: Readonly<ConnectionDetailsPanelProps>) {
  const config = useOntoverseConfig();
  const {
    graphData,
    reloadGraphData,
    dispatchSelection,
    onNodeIdSelect,
    renderConnectionDetails,
    canModifyConnection,
  } = useOntoverseContext();
  const connectionClient = useConnectionClient();
  const t = useT();
  const conn = useConnectionText();
  const { options } = useConnectableNodes();
  const richNodes = useRichDataStore((s) => s.nodes) as AnyNode[];

  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const resolvedType = resolveConnectionType(config.connections, connection.connectionType);
  const typeLabel = conn.of(resolvedType).label || connection.connectionType;
  const canEditByConfig =
    (config.permissions?.canEdit ?? true) && (resolvedType?.type.canCreate ?? true);
  const canDeleteByConfig =
    (config.permissions?.canDelete ?? true) && (resolvedType?.type.canDelete ?? true);

  const pendingEdges = usePendingConnectionEdges();
  const hasReverse = useMemo(
    () =>
      graphHasConnectionEdge(
        graphData,
        connection.targetId,
        connection.sourceId,
        connection.connectionType,
        pendingEdges,
      ),
    [
      graphData,
      pendingEdges,
      connection.sourceId,
      connection.targetId,
      connection.connectionType,
    ],
  );

  const properties = useMemo(
    () =>
      findConnectionEdgeProperties(
        graphData,
        connection.sourceId,
        connection.targetId,
        connection.connectionType,
      ),
    [graphData, connection.sourceId, connection.targetId, connection.connectionType],
  );

  const reverseProperties = useMemo(
    () =>
      findConnectionEdgeProperties(
        graphData,
        connection.targetId,
        connection.sourceId,
        connection.connectionType,
      ),
    [graphData, connection.sourceId, connection.targetId, connection.connectionType],
  );

  // Edit/delete remove both stored directions, so the app's rule must allow both.
  const allowedByApp =
    !canModifyConnection ||
    (canModifyConnection({ connection, properties }) &&
      (!hasReverse || canModifyConnection({ connection, properties: reverseProperties })));
  const canEdit = canEditByConfig && allowedByApp;
  const canDelete = canDeleteByConfig && allowedByApp;

  const fromLabel = nodeLabel(
    connection.sourceId,
    richNodes,
    t("nodeFallback", { id: connection.sourceId }),
  );
  const toLabel = nodeLabel(
    connection.targetId,
    richNodes,
    t("nodeFallback", { id: connection.targetId }),
  );
  const fromEndpoint = previewEndpoint(connection.sourceId, fromLabel, options);
  const toEndpoint = previewEndpoint(connection.targetId, toLabel, options);

  const selectEndpoint = useCallback(
    (nodeId: number) => {
      onNodeIdSelect(nodeId, {
        forceSelect: true,
        source: SelectionSource.FILTER,
      });
    },
    [onNodeIdSelect],
  );

  const handleDelete = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    try {
      await connectionClient.remove({
        sourceId: connection.sourceId,
        targetId: connection.targetId,
        // A bidirectional connection is one link to the user, drawn as a single
        // double-headed line, so it is removed as a whole rather than leaving a
        // half of it behind that nothing in the UI would let them get back to.
        bothDirections: hasReverse,
        connectionType: connection.connectionType,
      });
      dispatchSelection({ type: "TOGGLE_CONNECTION", connection });
      await reloadGraphData?.();
      setDeleteOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("couldNotDeleteConnection"));
    } finally {
      setSubmitting(false);
    }
  }, [connection, connectionClient, hasReverse, dispatchSelection, reloadGraphData, t]);

  return (
    <Box
      sx={
        embedded
          ? {
              mb: 0.5,
              px: 1,
              py: 0.75,
              borderRadius: 1,
              bgcolor: alpha(CONNECTION_SELECTED_COLOR, 0.16),
              border: `1px solid ${alpha(CONNECTION_SELECTED_COLOR, 0.4)}`,
            }
          : { m: 2 }
      }
    >
      <Box display="flex" alignItems="center" justifyContent="space-between" mb={embedded ? 0.5 : 1}>
        <Typography
          variant={embedded ? "caption" : "subtitle1"}
          fontWeight={600}
          sx={embedded ? { color: CONNECTION_SELECTED_COLOR } : undefined}
        >
          {t("selectedConnection")}
        </Typography>
        <Box>
          {canEdit ? (
            <Tooltip title={t("editConnection")}>
              <IconButton size="small" aria-label={t("editConnection")} onClick={() => setEditOpen(true)}>
                {EditOutlined ? <EditOutlined fontSize="small" /> : null}
              </IconButton>
            </Tooltip>
          ) : null}
          {canDelete ? (
            <Tooltip title={t("deleteConnection")}>
              <IconButton
                size="small"
                color="error"
                aria-label={t("deleteConnection")}
                onClick={() => setDeleteOpen(true)}
              >
                {DeleteOutline ? <DeleteOutline fontSize="small" /> : null}
              </IconButton>
            </Tooltip>
          ) : null}
          <Tooltip title={t("clearConnectionSelection")}>
            <IconButton
              size="small"
              aria-label={t("clearConnectionSelection")}
              onClick={() => dispatchSelection({ type: "TOGGLE_CONNECTION", connection })}
            >
              {Close ? <Close fontSize="small" /> : null}
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: embedded ? 0.5 : 2 }}>
        <EndpointChip label={fromLabel} nodeId={connection.sourceId} onSelect={selectEndpoint} />
        {hasReverse
          ? CompareArrows && <CompareArrows fontSize="small" color="action" />
          : ArrowForward && <ArrowForward fontSize="small" color="action" />}
        <EndpointChip label={toLabel} nodeId={connection.targetId} onSelect={selectEndpoint} />
      </Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {t("connectionTypeCaption", { type: typeLabel })}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {hasReverse
          ? t("directionBidirectional")
          : t("directionDirected", { from: fromLabel, to: toLabel })}
      </Typography>
      {renderConnectionDetails?.({ connection, properties })}

      {error ? (
        <Alert severity="error" sx={{ mt: 1 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}

      <EditConnectionModal
        open={editOpen}
        connection={connection}
        hasReverse={hasReverse}
        onClose={() => setEditOpen(false)}
      />

      <Dialog
        open={deleteOpen}
        onClose={() => !submitting && setDeleteOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ textAlign: "center", fontWeight: 600 }}>
          {t("deleteConnectionTitle")}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            {hasReverse
              ? t("deleteBidirectionalBody", { from: fromLabel, to: toLabel })
              : t("deleteDirectedBody", { from: fromLabel, to: toLabel })}
          </Typography>
          <ConnectionPreview
            sx={{ mt: 2 }}
            from={fromEndpoint}
            to={toEndpoint}
            bidirectional={hasReverse}
            arrowColor="error.main"
            caption={
              hasReverse ? t("deletesBidirectional") : t("deletesDirected")
            }
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteOpen(false)} disabled={submitting} color="inherit">
            {t("cancel")}
          </Button>
          <Button color="error" variant="contained" disabled={submitting} onClick={() => void handleDelete()}>
            {t("delete")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
