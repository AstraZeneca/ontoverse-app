"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import {
  listConnectionTypes,
  resolveConnectionType,
  type ConnectionSelection,
} from "@ontoverse/core";
import { useOntoverseConfig, useOntoverseContext } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";
import { useConnectionClient } from "../details/useApiClients";
import { ConnectionEndpointsForm } from "../details/ConnectionEndpointsForm";
import { ConnectionPreview } from "../details/ConnectionPreview";
import { ConnectionTypePicker } from "../details/ConnectionTypePicker";
import {
  useConnectableNodes,
  type ConnectableOption,
} from "../details/useConnectableNodes";
import {
  directionForType,
  initialDirection,
  isBidirectional,
  previewOrder,
  resolveConnectionEnds,
  type ConnectionDirection,
} from "../details/connectionDirection";

export interface EditConnectionModalProps {
  open: boolean;
  connection: ConnectionSelection;
  /** True when the graph holds this connection in both directions. */
  hasReverse: boolean;
  onClose: () => void;
  /** Placeholder for the source/target search fields (defaults to the config label). */
  searchPlaceholder?: string;
}

/**
 * Move an existing connection to different ends, point it a different way,
 * or change its type when more than one creatable type is configured.
 * Deliberately the same dialog as creating one — same fields, same preview —
 * because editing is the same statement about the graph, just applied to a link
 * that is already there.
 */
export function EditConnectionModal({
  open,
  connection,
  hasReverse,
  onClose,
  searchPlaceholder,
}: Readonly<EditConnectionModalProps>) {
  const config = useOntoverseConfig();
  const t = useT();
  const { reloadGraphData, dispatchSelection } = useOntoverseContext();
  const connectionClient = useConnectionClient();
  const { options, collectionsConnectable, itemGroup, collectionGroup } =
    useConnectableNodes();

  const creatableTypes = useMemo(
    () => listConnectionTypes(config.connections, { creatableOnly: true }),
    [config.connections],
  );
  const [connectionType, setConnectionType] = useState(connection.connectionType);
  const resolvedType = resolveConnectionType(config.connections, connectionType);
  const directionality = resolvedType?.type.directionality ?? "user-selectable";
  const typeColor = resolvedType?.type.selectedColor;
  const dialogTitle = t("editConnectionModalTitle");
  const placeholder = searchPlaceholder ?? t("connectSearchPlaceholder");
  const connectHint = t("connectHint", { itemGroup, collectionGroup });

  const [source, setSource] = useState<ConnectableOption | null>(null);
  const [target, setTarget] = useState<ConnectableOption | null>(null);
  const [direction, setDirection] = useState<ConnectionDirection>("forward");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const openedType =
      resolveConnectionType(config.connections, connection.connectionType)?.id ??
      connection.connectionType;
    setConnectionType(openedType);
    setSource(options.find((o) => o.id === connection.sourceId) ?? null);
    setTarget(options.find((o) => o.id === connection.targetId) ?? null);
    const openedResolved = resolveConnectionType(config.connections, openedType);
    setDirection(
      initialDirection(
        openedResolved?.type.directionality ?? "user-selectable",
        hasReverse,
      ),
    );
    setError(null);
  }, [
    open,
    options,
    connection.sourceId,
    connection.targetId,
    connection.connectionType,
    hasReverse,
    config.connections,
  ]);

  const handleTypeChange = useCallback(
    (nextType: string) => {
      setConnectionType(nextType);
      const next = resolveConnectionType(config.connections, nextType);
      setDirection((current) =>
        directionForType(current, next?.type.directionality ?? "user-selectable"),
      );
    },
    [config.connections],
  );

  const resolved = useMemo(
    () => resolveConnectionEnds(source, target, direction, directionality),
    [source, target, direction, directionality],
  );

  const handleSubmit = useCallback(async () => {
    if (!source || !target) {
      setError(t("chooseSourceAndTarget"));
      return;
    }
    if (source.id === target.id) {
      setError(t("sourceTargetMustDiffer"));
      return;
    }
    if (!resolved) return;
    const link = resolved;
    setSubmitting(true);
    setError(null);
    try {
      await connectionClient.update({
        oldSourceId: connection.sourceId,
        oldTargetId: connection.targetId,
        newSourceId: link.fromId,
        newTargetId: link.toId,
        bidirectional: link.bidirectional,
        connectionType,
        oldConnectionType: connection.connectionType,
      });
      dispatchSelection({
        type: "TOGGLE_CONNECTION",
        connection: {
          connectionType,
          sourceId: link.fromId,
          targetId: link.toId,
        },
        preserveEntitySelection: true,
      });
      await reloadGraphData?.();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("couldNotUpdateConnection"));
    } finally {
      setSubmitting(false);
    }
  }, [
    source,
    target,
    resolved,
    connection,
    connectionType,
    connectionClient,
    dispatchSelection,
    reloadGraphData,
    onClose,
    t,
  ]);

  const [previewLeft, previewRight] = previewOrder(source, target, direction);
  const bidirectional = isBidirectional(direction, directionality);

  return (
    <Dialog
      open={open}
      onClose={() => !submitting && onClose()}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle sx={{ textAlign: "center", fontWeight: 600 }}>
        {dialogTitle}
      </DialogTitle>
      <DialogContent>
        <ConnectionTypePicker
          types={creatableTypes}
          value={connectionType}
          onChange={handleTypeChange}
        />
        {/* Above the pickers: the option list opens downward and would cover it. */}
        {collectionsConnectable ? (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", pt: 1 }}
          >
            {connectHint}
          </Typography>
        ) : null}

        <ConnectionEndpointsForm
          options={options}
          source={source}
          target={target}
          onSourceChange={setSource}
          onTargetChange={setTarget}
          direction={direction}
          onDirectionChange={setDirection}
          directionality={directionality}
          grouped={collectionsConnectable}
          searchPlaceholder={placeholder}
        />

        <ConnectionPreview
          sx={{ mt: 2.5 }}
          from={previewLeft}
          to={previewRight}
          bidirectional={bidirectional}
          arrowColor={typeColor}
          caption={
            bidirectional
              ? t("savesBidirectional")
              : t("savesDirected")
          }
        />

        {error ? (
          <Typography color="error" variant="body2" sx={{ mt: 2 }}>
            {error}
          </Typography>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          {t("cancel")}
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleSubmit()}
          disabled={submitting || !resolved || !resolvedType}
        >
          {t("saveChanges")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
