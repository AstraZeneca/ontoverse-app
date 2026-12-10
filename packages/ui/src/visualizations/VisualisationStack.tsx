"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Box } from "@mui/material";
import type {
  VisualizationChildElement,
  VisualizationChildProps,
  VisualizationId,
} from "./types";
import VisualizationZoomControls from "./VisualizationZoomControls";
import {
  ConnectionTypeFilter,
  ConnectionVisibilityToggle,
  CONNECTION_TYPE_FILTER_PORTAL_ID,
  CONNECTION_VISIBILITY_TOGGLE_PORTAL_ID,
} from "./ConnectionFilterToggle";
import {
  LabelVisibilityToggle,
  LABEL_VISIBILITY_TOGGLE_PORTAL_ID,
} from "./LabelVisibilityToggle";
import { VisualizationActiveContext } from "../context/VisualizationActiveContext";
import {
  VisualisationStackContext,
  useVisualisationStack,
} from "./VisualisationStackContext";
import {
  VisualisationStackToggle,
  VIZ_MODE_TOGGLE_PORTAL_ID,
} from "./VisualisationStackToggle";

export { useVisualisationStack } from "./VisualisationStackContext";

export { VisualizationActiveContext, useVisualizationActive } from "../context/VisualizationActiveContext";

function isVisualizationChild(
  child: ReactNode,
): child is VisualizationChildElement {
  return (
    isValidElement(child) &&
    typeof child.props === "object" &&
    child.props !== null &&
    "id" in child.props &&
    "label" in child.props
  );
}

function VisualisationStackRoot({
  children,
  defaultActiveId,
  drawerOpen = false,
}: Readonly<{
  children: ReactNode;
  defaultActiveId?: VisualizationId;
  drawerOpen?: boolean;
}>) {
  const definitions = useMemo(() => {
    return Children.toArray(children)
      .filter(isVisualizationChild)
      .map((element) => {
        const props = element.props as VisualizationChildProps;
        return {
          id: props.id,
          label: props.label,
          tooltip: props.tooltip,
          icon: props.icon,
          supportsZoomControls: props.supportsZoomControls,
          supportsConnectionFilter: props.supportsConnectionFilter,
          supportsLabelVisibility: props.supportsLabelVisibility,
          keepMountedWhenInactive: props.keepMountedWhenInactive,
          element,
        };
      });
  }, [children]);

  const [activeId, setActiveId] = useState<VisualizationId>(
    defaultActiveId ?? definitions[0]?.id ?? "",
  );
  const [togglePortalTarget, setTogglePortalTarget] = useState<HTMLElement | null>(
    null,
  );
  const [typeFilterPortalTarget, setTypeFilterPortalTarget] =
    useState<HTMLElement | null>(null);
  const [visibilityTogglePortalTarget, setVisibilityTogglePortalTarget] =
    useState<HTMLElement | null>(null);
  const [labelVisibilityPortalTarget, setLabelVisibilityPortalTarget] =
    useState<HTMLElement | null>(null);

  useEffect(() => {
    setTogglePortalTarget(document.getElementById(VIZ_MODE_TOGGLE_PORTAL_ID));
    setTypeFilterPortalTarget(
      document.getElementById(CONNECTION_TYPE_FILTER_PORTAL_ID),
    );
    setVisibilityTogglePortalTarget(
      document.getElementById(CONNECTION_VISIBILITY_TOGGLE_PORTAL_ID),
    );
    setLabelVisibilityPortalTarget(
      document.getElementById(LABEL_VISIBILITY_TOGGLE_PORTAL_ID),
    );
  }, []);

  const stackValue = useMemo(
    () => ({ activeId, setActiveId, definitions }),
    [activeId, definitions],
  );

  const layers = useMemo(
    () =>
      definitions.map((definition) => {
        const isActive = activeId === definition.id;
        const keepMounted = Boolean(definition.keepMountedWhenInactive);

        if (!isActive && !keepMounted) {
          return null;
        }

        return (
          <VisualizationActiveContext.Provider key={definition.id} value={isActive}>
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                zIndex: isActive ? 2 : 1,
                visibility: isActive ? "visible" : "hidden",
                pointerEvents: isActive ? "auto" : "none",
              }}
            >
              {definition.element}
            </Box>
          </VisualizationActiveContext.Provider>
        );
      }),
    [definitions, activeId],
  );

  return (
    <VisualisationStackContext.Provider value={stackValue}>
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: "calc(100vh - 64px)",
          minHeight: 360,
        }}
      >
        {togglePortalTarget
          ? createPortal(<VisualisationStackToggle />, togglePortalTarget)
          : null}
        {layers}
        {typeFilterPortalTarget
          ? createPortal(<ConnectionTypeFilter />, typeFilterPortalTarget)
          : null}
        {visibilityTogglePortalTarget
          ? createPortal(
              <ConnectionVisibilityToggle />,
              visibilityTogglePortalTarget,
            )
          : null}
        {labelVisibilityPortalTarget
          ? createPortal(
              <LabelVisibilityToggle />,
              labelVisibilityPortalTarget,
            )
          : null}
        <ZoomControlsSlot />
      </Box>
    </VisualisationStackContext.Provider>
  );
}

function ZoomControlsSlot() {
  const stack = useVisualisationStack();
  const active = stack.definitions.find((d) => d.id === stack.activeId);
  if (!active?.supportsZoomControls) return null;
  return <VisualizationZoomControls />;
}

export function VisualisationStack(
  props: Readonly<{
    children: ReactNode;
    defaultActiveId?: VisualizationId;
    drawerOpen?: boolean;
  }>,
) {
  return <VisualisationStackRoot {...props} />;
}

VisualisationStack.ZoomControls = ZoomControlsSlot;

export default VisualisationStack;
