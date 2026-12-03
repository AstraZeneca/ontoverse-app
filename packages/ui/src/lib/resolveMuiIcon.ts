import type { ComponentType } from "react";
import type { SvgIconProps } from "@mui/material/SvgIcon";

/**
 * Unwrap CJS/ESM interop objects from pre-built bundles.
 *
 * In a monolithic Next app, `import Icon from "@mui/icons-material/X"` resolves
 * to a React component. When icons are imported inside a pre-built workspace
 * package (dist + transpilePackages), webpack can leave the binding as a module
 * object like `{ default: IconComponent, __esModule: true }` instead of the
 * component itself — React then throws "Element type is invalid… got: object".
 */
export function resolveMuiIcon(
  Icon: unknown,
): ComponentType<SvgIconProps> | null {
  let current: unknown = Icon;
  for (let depth = 0; depth < 5 && current != null; depth++) {
    if (typeof current === "function") {
      return current as ComponentType<SvgIconProps>;
    }
    if (typeof current === "object") {
      const candidate = current as Record<string, unknown>;
      if ("$$typeof" in candidate) {
        return current as ComponentType<SvgIconProps>;
      }
      const nested = candidate.default;
      if (nested != null && nested !== current) {
        current = nested;
        continue;
      }
    }
    break;
  }
  return null;
}
