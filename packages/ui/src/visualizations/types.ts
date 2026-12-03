import type { ComponentType, ReactElement, ReactNode } from "react";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import type { OntoverseContextValue } from "../context/types";

export type VisualizationId = string;

/** Metadata supplied on each visualization child of VisualisationStack. */
export interface VisualizationChildProps {
  id: VisualizationId;
  label: string;
  tooltip?: string;
  icon?: ComponentType<SvgIconProps>;
  supportsZoomControls?: boolean;
  supportsConnectionFilter?: boolean;
  /** Pack-graph labels toggle (items / collections / both). */
  supportsLabelVisibility?: boolean;
  keepMountedWhenInactive?: boolean;
  /** Injected by VisualisationStack when rendering layers. */
  isActive?: boolean;
  children?: ReactNode;
}

export interface VisualizationRenderProps {
  context: OntoverseContextValue;
  isActive: boolean;
}

export type VisualizationChildElement = ReactElement<VisualizationChildProps>;

export interface VisualisationStackContextValue {
  activeId: VisualizationId;
  setActiveId: (id: VisualizationId) => void;
  definitions: Array<{
    id: VisualizationId;
    label: string;
    tooltip?: string;
    icon?: ComponentType<SvgIconProps>;
    supportsZoomControls?: boolean;
    supportsConnectionFilter?: boolean;
    supportsLabelVisibility?: boolean;
    keepMountedWhenInactive?: boolean;
    element: VisualizationChildElement;
  }>;
}
