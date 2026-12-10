import type { SxProps, Theme } from "@mui/material/styles";

/**
 * The outlined pill used by every control in the top bar's action row (Connect,
 * the connection-type selector, the show-all toggle). Shared so the controls
 * that sit next to each other read as one row of buttons rather than three
 * separately styled ones.
 */
export const APP_BAR_PILL_SX: SxProps<Theme> = {
  height: 30,
  minHeight: 30,
  px: 1.25,
  borderRadius: 999,
  fontSize: 13,
  fontWeight: 600,
  lineHeight: 1,
  textTransform: "none",
  whiteSpace: "nowrap",
  color: "#fff",
  border: "1px solid rgba(255,255,255,0.35)",
  "&:hover": {
    border: "1px solid rgba(255,255,255,0.6)",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
};
