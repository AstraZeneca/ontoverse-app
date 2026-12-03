"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import {
  appendConnectionAndZoom,
  listConnectionTypes,
  resolveConnectionType,
} from "@ontoverse/core";
import { useOntoverseConfig, useOntoverseContext } from "../context/OntoverseContext";
import { useAppShell } from "../appshell/AppShellContext";
import { useT } from "../i18n/LocaleContext";
import { useConnectionText } from "../i18n/connectionText";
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

export interface ConnectModalProps {
  /** Dialog title (defaults to config label or "Create connection"). */
  title?: string;
  /** Placeholder for the source/target search fields (defaults to the config label). */
  searchPlaceholder?: string;
}

/**
 * AppShell-driven connect dialog: opens from `openConnectionDialog`, pre-fills
 * the source from the shared selection, respects the connection type's
 * directionality (from config), persists via the config-driven connection
 * client (typed events), draws the new link on the launch graph, and reloads.
 */
export function ConnectModal({ title, searchPlaceholder }: Readonly<ConnectModalProps>) {
  const config = useOntoverseConfig();
  const t = useT();
  const conn = useConnectionText();
  const { connectionDialog, closeConnectionDialog } = useAppShell();
  const { reloadGraphData } = useOntoverseContext();
  const connectionClient = useConnectionClient();
  const { options, collectionsConnectable, itemGroup, collectionGroup } =
    useConnectableNodes();
  const connectHint = t("connectHint", { itemGroup, collectionGroup });

  const creatableTypes = useMemo(
    () => listConnectionTypes(config.connections, { creatableOnly: true }),
    [config.connections],
  );
  const [connectionType, setConnectionType] = useState("");
  const resolvedType = resolveConnectionType(config.connections, connectionType);
  const directionality = resolvedType?.type.directionality ?? "user-selectable";
  const typeColor = resolvedType?.type.selectedColor;
  const typeTitleSuffix = resolvedType
    ? ` \u2014 ${conn.of(resolvedType).label}`
    : "";
  const dialogTitle =
    title ??
    (config.labels?.connectModalTitle
      ? t("connectModalTitle")
      : `${t("connectModalTitle")}${typeTitleSuffix}`);
  const placeholder = searchPlaceholder ?? t("connectSearchPlaceholder");

  const [source, setSource] = useState<ConnectableOption | null>(null);
  const [target, setTarget] = useState<ConnectableOption | null>(null);
  const [direction, setDirection] = useState<ConnectionDirection>("forward");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const open = connectionDialog.open;

  useEffect(() => {
    if (!open) return;
    const requested = resolveConnectionType(
      config.connections,
      connectionDialog.connectionType,
    );
    const initial =
      (requested?.type.canCreate !== false ? requested?.id : undefined) ??
      creatableTypes[0]?.id ??
      "";
    setConnectionType(initial);
    const initialResolved = resolveConnectionType(config.connections, initial);
    setDirection(
      initialDirection(initialResolved?.type.directionality ?? "user-selectable"),
    );
  }, [
    open,
    config.connections,
    connectionDialog.connectionType,
    creatableTypes,
  ]);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNotice(null);
    setTarget(
      connectionDialog.targetId != null
        ? options.find((o) => o.id === connectionDialog.targetId) ?? null
        : null,
    );
    setSource(
      connectionDialog.sourceId != null
        ? options.find((o) => o.id === connectionDialog.sourceId) ?? null
        : null,
    );
  }, [open, connectionDialog.sourceId, connectionDialog.targetId, options]);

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
      await connectionClient.create({
        sourceId: link.fromId,
        targetId: link.toId,
        bidirectional: link.bidirectional,
        connectionType,
      });
      const drawn = appendConnectionAndZoom(
        link.fromId,
        link.toId,
        link.bidirectional,
        connectionType,
      );
      if (!drawn) {
        if (reloadGraphData) {
          await reloadGraphData();
          closeConnectionDialog();
          return;
        }
        setNotice(t("connectionSavedNotice"));
        return;
      }
      closeConnectionDialog();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("couldNotSaveConnection"));
    } finally {
      setSubmitting(false);
    }
  }, [source, target, resolved, connectionClient, connectionType, reloadGraphData, closeConnectionDialog, t]);

  const [previewLeft, previewRight] = previewOrder(source, target, direction);
  const bidirectional = isBidirectional(direction, directionality);

  return (
    <Dialog open={open} onClose={closeConnectionDialog} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ textAlign: "center", fontWeight: 600 }}>{dialogTitle}</DialogTitle>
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
              ? t("createsBidirectional")
              : t("createsDirected")
          }
        />

        {error ? (
          <Typography color="error" variant="body2" sx={{ mt: 2 }}>
            {error}
          </Typography>
        ) : null}
        {notice ? (
          <Alert severity="warning" sx={{ mt: 2 }} onClose={() => setNotice(null)}>
            {notice}
          </Alert>
        ) : null}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={closeConnectionDialog} disabled={submitting} color="inherit">
          {t("cancel")}
        </Button>
        <Button
          variant="contained"
          onClick={() => void handleSubmit()}
          disabled={submitting || !resolved || !resolvedType}
        >
          {t("saveConnection")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
