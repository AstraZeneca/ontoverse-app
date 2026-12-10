"use client";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

/** Titled, boxed section used to group detail fields. */
export function DetailSection({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  if (!children) return null;
  return (
    <Box sx={{ mb: 2 }}>
      <Typography
        variant="overline"
        sx={{
          display: "block",
          color: "primary.main",
          fontWeight: 700,
          letterSpacing: "0.08em",
          lineHeight: 1.4,
          mb: 0.75,
        }}
      >
        {title}
      </Typography>
      <Box
        sx={{
          bgcolor: "background.paper",
          borderRadius: 1,
          border: "1px solid",
          borderColor: "divider",
          px: 1.5,
          py: 0.25,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
