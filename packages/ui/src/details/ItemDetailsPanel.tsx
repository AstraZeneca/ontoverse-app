"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import type { GraphNodeType } from "@ontoverse/core";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useOntoverseConfig, useOntoverseContext } from "../context/OntoverseContext";
import { useT } from "../i18n/LocaleContext";
import { getSelectedItemSurfaceBg } from "../filter/DefaultItemRow";
import { useItemsClient } from "./useApiClients";
import { resolveDetailDefinition, type DetailDefinition } from "./registry";
import { DEFAULT_ITEM_DETAIL_DEFINITION } from "./GenericDetailsBody";

const DeleteOutline = resolveMuiIcon(DeleteOutlineIcon);

export interface ItemDetailsPanelProps {
  node: GraphNodeType;
  /** Item-kind renderers; a catch-all generic body is always appended. */
  definitions?: DetailDefinition[];
  /** Optional footer (e.g. a connections list) rendered below the body. */
  connectionsFooter?: ReactNode;
}

/**
 * Generic details chrome for a selected item: a type chip + (optionally linked)
 * title + delete action (gated by config permissions/features), a body rendered
 * by the winning registry definition, and an optional connections footer slot.
 */
export function ItemDetailsPanel({
  node,
  definitions,
  connectionsFooter,
}: Readonly<ItemDetailsPanelProps>) {
  const theme = useTheme();
  const config = useOntoverseConfig();
  const { reloadGraphData, dispatchSelection } = useOntoverseContext();
  const itemsClient = useItemsClient();
  const t = useT();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const resolvedDefs = useMemo(
    () => [...(definitions ?? []), DEFAULT_ITEM_DETAIL_DEFINITION],
    [definitions],
  );
  const definition =
    resolveDetailDefinition(resolvedDefs, node) ?? DEFAULT_ITEM_DETAIL_DEFINITION;

  const canDelete =
    (config.permissions?.canDelete ?? true) && (config.features?.delete ?? true);

  const title =
    definition.getTitle?.(node) ||
    node.title ||
    node.label ||
    t("itemFallback", { id: node.id });
  const kindKey = `detail.kind.${definition.kind}`;
  const kindLabel = t(kindKey);
  const displayName =
    definition.kind === "generic"
      ? t("itemChip")
      : kindLabel === kindKey
        ? definition.displayName
        : kindLabel;
  const titleHref = definition.titleLink?.(node);

  const handleConfirmDelete = useCallback(async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await itemsClient.deleteNode(node.id);
      dispatchSelection({ type: "CLEAR" });
      await reloadGraphData?.();
      setConfirmOpen(false);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : t("deleteFailed"));
    } finally {
      setDeleting(false);
    }
  }, [itemsClient, node.id, dispatchSelection, reloadGraphData, t]);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        alignSelf: "stretch",
        height: "100%",
        minHeight: 0,
        bgcolor: getSelectedItemSurfaceBg(theme),
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          px: 2,
          pt: 1.75,
          pb: 1.25,
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Chip label={displayName} size="small" color="primary" variant="outlined" sx={{ mb: 0.75 }} />
            <Typography variant="subtitle1" component="div" sx={{ fontWeight: 700, lineHeight: 1.3, wordBreak: "break-word" }}>
              {titleHref ? (
                <Link target="_blank" rel="noopener noreferrer" href={titleHref} underline="hover" color="inherit">
                  {title}
                </Link>
              ) : (
                title
              )}
            </Typography>
            {node.label && node.label !== title ? (
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.35 }}>
                {node.label}
              </Typography>
            ) : null}
          </Box>
          {canDelete ? (
            <Tooltip title={t("deleteNodeTooltip")}>
              <IconButton
                size="small"
                color="error"
                aria-label={t("deleteNode")}
                onClick={() => {
                  setDeleteError(null);
                  setConfirmOpen(true);
                }}
              >
                {DeleteOutline ? <DeleteOutline fontSize="small" /> : null}
              </IconButton>
            </Tooltip>
          ) : null}
        </Box>
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", overscrollBehavior: "contain", px: 2, py: 1.5 }}>
        {definition.renderBody(node)}
      </Box>

      {connectionsFooter}

      <Dialog open={confirmOpen} onClose={() => !deleting && setConfirmOpen(false)}>
        <DialogTitle>{t("deleteNodeTitle")}</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            {t("deleteNodeBody")}
          </Typography>
          {deleteError ? (
            <Typography color="error" variant="body2" sx={{ mt: 1 }}>
              {deleteError}
            </Typography>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} disabled={deleting}>
            {t("cancel")}
          </Button>
          <Button color="error" variant="contained" onClick={() => void handleConfirmDelete()} disabled={deleting}>
            {t("delete")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
