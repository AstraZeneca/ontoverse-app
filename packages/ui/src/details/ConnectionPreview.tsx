"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";
import { useT } from "../i18n/LocaleContext";

export interface ConnectionPreviewEndpoint {
  label: string;
  /** Where the node sits in the hierarchy; tells namesakes apart. */
  context?: string;
}

export interface ConnectionPreviewProps {
  from: ConnectionPreviewEndpoint | null;
  to: ConnectionPreviewEndpoint | null;
  bidirectional: boolean;
  /** Stands in for an end that has not been chosen yet. */
  fromFallback?: string;
  toFallback?: string;
  /** One line under the two ends saying what the action will do. */
  caption?: ReactNode;
  /** Arrow colour — the accent that carries the meaning of the action. */
  arrowColor?: string;
  sx?: SxProps<Theme>;
}

function PreviewEnd({
  endpoint,
  fallback,
}: Readonly<{ endpoint: ConnectionPreviewEndpoint | null; fallback: string }>) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ fontWeight: 700, fontSize: 18 }}>{endpoint?.label ?? fallback}</Box>
      {endpoint?.context ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
          {endpoint.context}
        </Typography>
      ) : null}
    </Box>
  );
}

/**
 * The two ends of a connection with the arrow between them, as shown before
 * creating one and before deleting one. Repeating the hierarchy path under each
 * name is what makes it useful: names repeat across the tree, so the path is
 * often the only way to see which of several namesakes is about to change.
 */
export function ConnectionPreview({
  from,
  to,
  bidirectional,
  fromFallback,
  toFallback,
  caption,
  arrowColor = "primary.main",
  sx,
}: Readonly<ConnectionPreviewProps>) {
  const t = useT();
  const resolvedFrom = fromFallback ?? t("from");
  const resolvedTo = toFallback ?? t("to");
  return (
    <Box
      sx={[
        {
          py: 1,
          px: 1.5,
          borderRadius: 2,
          bgcolor: "action.hover",
          border: "1px solid",
          borderColor: "divider",
          textAlign: "center",
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1 }}>
        <PreviewEnd endpoint={from} fallback={resolvedFrom} />
        <Box
          component="span"
          sx={{ fontSize: 26, lineHeight: 1, color: arrowColor, fontWeight: 700 }}
        >
          {bidirectional ? "\u2194" : "\u2192"}
        </Box>
        <PreviewEnd endpoint={to} fallback={resolvedTo} />
      </Box>
      {caption ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
