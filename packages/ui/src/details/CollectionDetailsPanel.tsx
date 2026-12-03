"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import type { BranchNodeByD3 } from "@ontoverse/core";
import { getSelectedItemSurfaceBg } from "../filter/DefaultItemRow";
import { useT } from "../i18n/LocaleContext";
import { collectCollectionDetailFields } from "./collectionDetails";
import { DetailFieldList } from "./DetailFieldList";
import { DetailSection } from "./DetailSection";

export interface CollectionDetailsPanelProps {
  node: BranchNodeByD3<unknown, unknown>;
  /** Connections footer, rendered below the properties (see `DetailsPanel`). */
  connectionsFooter?: ReactNode;
}

/**
 * Details chrome for a selected collection: type chip, title, and a properties
 * list built from the node's props plus hierarchy metadata (parent, level,
 * nested collections, member count).
 */
export function CollectionDetailsPanel({
  node,
  connectionsFooter,
}: Readonly<CollectionDetailsPanelProps>) {
  const theme = useTheme();
  const t = useT();
  const data = node.data;
  const title = data.title || data.label || t("collectionFallback", { id: data.id });
  const fields = collectCollectionDetailFields(node, {
    parent: t("fieldParent"),
    level: t("fieldLevel"),
    nestedCollections: t("fieldNestedCollections"),
    members: t("fieldMembers"),
  });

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
        <Chip
          label={t("collectionChip")}
          size="small"
          color="primary"
          variant="outlined"
          sx={{ mb: 0.75 }}
        />
        <Typography
          variant="subtitle1"
          component="div"
          sx={{ fontWeight: 700, lineHeight: 1.3, wordBreak: "break-word" }}
        >
          {title}
        </Typography>
        {data.label && data.label !== title ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.35 }}>
            {data.label}
          </Typography>
        ) : null}
      </Box>

      <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", overscrollBehavior: "contain", px: 2, py: 1.5 }}>
        {fields.length ? (
          <DetailSection title={t("properties")}>
            <DetailFieldList fields={fields} />
          </DetailSection>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {t("noCollectionProperties")}
          </Typography>
        )}
      </Box>

      {connectionsFooter}
    </Box>
  );
}
