"use client";

import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ReactNode } from "react";

export interface SidePanelProps {
  children: ReactNode;
  /** When true, the panel scrolls internally and fills available height. */
  scroll?: boolean;
  sx?: SxProps<Theme>;
}

/**
 * A reusable, flex-friendly panel section used inside the right drawer (and
 * anywhere a scrollable content region is needed). Domain-neutral chrome only;
 * callers supply the content (search, filter, details, etc.).
 */
export function SidePanel({ children, scroll = true, sx }: Readonly<SidePanelProps>) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        width: "100%",
        overflow: scroll ? "auto" : "visible",
        overscrollBehavior: "contain",
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
