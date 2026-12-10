"use client";

import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CompareArrowsIcon from "@mui/icons-material/CompareArrows";
import { resolveMuiIcon } from "../lib/resolveMuiIcon";
import { useT } from "../i18n/LocaleContext";
import { ConnectableNodePicker } from "./ConnectableNodePicker";
import type { ConnectableOption } from "./useConnectableNodes";
import {
  canSelectBothWays,
  canSelectDirection,
  isBidirectional,
  type ConnectionDirection,
  type ConnectionDirectionality,
} from "./connectionDirection";

const ArrowForward = resolveMuiIcon(ArrowForwardIcon);
const ArrowBack = resolveMuiIcon(ArrowBackIcon);
const CompareArrows = resolveMuiIcon(CompareArrowsIcon);

export interface ConnectionEndpointsFormProps {
  options: ConnectableOption[];
  source: ConnectableOption | null;
  target: ConnectableOption | null;
  onSourceChange: (option: ConnectableOption | null) => void;
  onTargetChange: (option: ConnectableOption | null) => void;
  direction: ConnectionDirection;
  onDirectionChange: (direction: ConnectionDirection) => void;
  directionality: ConnectionDirectionality;
  /** Split the option list into item/collection groups. */
  grouped?: boolean;
  searchPlaceholder?: string;
}

/**
 * The From / direction / To row, shared by the create and edit dialogs so both
 * ways of describing a connection look and behave the same. Directed and
 * user-selectable types get a direction control (one-way types omit both-ways);
 * types fixed as bidirectional show that as a static icon.
 */
export function ConnectionEndpointsForm({
  options,
  source,
  target,
  onSourceChange,
  onTargetChange,
  direction,
  onDirectionChange,
  directionality,
  grouped = false,
  searchPlaceholder,
}: Readonly<ConnectionEndpointsFormProps>) {
  const t = useT();
  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, pt: 1 }}>
      <Box sx={{ flex: "1 1 0", minWidth: 0 }}>
        <ConnectableNodePicker
          label={t("from")}
          placeholder={searchPlaceholder}
          options={options}
          value={source}
          onChange={onSourceChange}
          grouped={grouped}
        />
      </Box>

      {canSelectDirection(directionality) ? (
        <ToggleButtonGroup
          exclusive
          size="small"
          value={direction}
          onChange={(_, next: ConnectionDirection | null) => next && onDirectionChange(next)}
          aria-label={t("connectionDirection")}
          sx={{ flex: "0 0 auto", mt: 0.25 }}
        >
          <ToggleButton value="forward" aria-label={t("fromToTo")}>
            <Tooltip title={t("fromToTooltip")}>
              {ArrowForward ? <ArrowForward fontSize="small" /> : <span>&rarr;</span>}
            </Tooltip>
          </ToggleButton>
          {canSelectBothWays(directionality) ? (
            <ToggleButton value="both" aria-label={t("bothDirections")}>
              <Tooltip title={t("bothDirections")}>
                {CompareArrows ? <CompareArrows fontSize="small" /> : <span>&harr;</span>}
              </Tooltip>
            </ToggleButton>
          ) : null}
          <ToggleButton value="backward" aria-label={t("toToFrom")}>
            <Tooltip title={t("toFromTooltip")}>
              {ArrowBack ? <ArrowBack fontSize="small" /> : <span>&larr;</span>}
            </Tooltip>
          </ToggleButton>
        </ToggleButtonGroup>
      ) : (
        <Box sx={{ flex: "0 0 auto", mt: 1.25, color: "text.secondary" }}>
          {isBidirectional(direction, directionality)
            ? CompareArrows && <CompareArrows fontSize="small" />
            : ArrowForward && <ArrowForward fontSize="small" />}
        </Box>
      )}

      <Box sx={{ flex: "1 1 0", minWidth: 0 }}>
        <ConnectableNodePicker
          label={t("to")}
          placeholder={searchPlaceholder}
          options={options}
          value={target}
          onChange={onTargetChange}
          grouped={grouped}
        />
      </Box>
    </Box>
  );
}
