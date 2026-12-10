import type { SvgIconProps } from "@mui/material/SvgIcon";
import { resolveMuiIcon } from "./resolveMuiIcon";

/** Renders a MUI icon after unwrapping module interop (required in library dist). */
export function MuiIcon({
  icon,
  ...props
}: { icon: unknown } & SvgIconProps) {
  const Icon = resolveMuiIcon(icon);
  return Icon ? <Icon {...props} /> : null;
}
