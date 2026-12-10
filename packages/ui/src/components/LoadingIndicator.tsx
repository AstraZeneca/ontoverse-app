"use client";

import { Box, CircularProgress, Typography } from "@mui/material";

export interface LoadingIndicatorProps {
  /** Optional text shown beneath the spinner. */
  label?: string;
  /** Spinner diameter in px. */
  size?: number;
  /** Minimum height of the centering container in px. */
  minHeight?: number;
}

/**
 * Domain-neutral centered loading spinner with an optional label. Used as the
 * fallback UI for lazily-loaded visualizations and suspense boundaries.
 */
export function LoadingIndicator({
  label,
  size = 28,
  minHeight = 120,
}: Readonly<LoadingIndicatorProps>) {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        minHeight,
        gap: 1,
      }}
    >
      <CircularProgress size={size} />
      {label ? (
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      ) : null}
    </Box>
  );
}

export default LoadingIndicator;
