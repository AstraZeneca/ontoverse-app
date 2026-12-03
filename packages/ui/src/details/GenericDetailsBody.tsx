"use client";

import Typography from "@mui/material/Typography";
import type { GraphNodeType } from "@ontoverse/core";
import { useT } from "../i18n/LocaleContext";
import { DetailSection } from "./DetailSection";
import { DetailFieldList } from "./DetailFieldList";
import { collectDisplayProps } from "./displayProps";
import type { DetailDefinition } from "./registry";

/** Catch-all body: lists every non-empty scalar/array prop of the item. */
export function GenericDetailsBody({ node }: Readonly<{ node: GraphNodeType }>) {
  const t = useT();
  const fields = collectDisplayProps(node.props);
  if (!fields.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        {t("noItemProperties")}
      </Typography>
    );
  }
  return (
    <DetailSection title={t("properties")}>
      <DetailFieldList fields={fields} />
    </DetailSection>
  );
}

/** Default catch-all definition; always last in a registry. */
export const DEFAULT_ITEM_DETAIL_DEFINITION: DetailDefinition = {
  kind: "generic",
  displayName: "Item",
  priority: 0,
  matches: () => true,
  getTitle: (node) => node.title || node.label,
  renderBody: (node) => <GenericDetailsBody node={node} />,
};
