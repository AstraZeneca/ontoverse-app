"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_APP_CONFIG,
  getActiveRuntime,
  resolveConnectionType,
} from "@ontoverse/core";
import { useOntoverseConfig, useOntoverseContext } from "../context/OntoverseContext";
import {
  buildConnectionDialogState,
  CLOSED_CONNECTION_DIALOG,
  shouldAutoOpenDrawer,
} from "./appShellLogic";
import { useConfigQueryFlag } from "./configMode";
import type {
  AppShellProviderProps,
  AppShellValue,
  ConnectionDialogState,
} from "./types";

const AppShellContext = createContext<AppShellValue | null>(null);

/**
 * Multi-graph-aware app-shell state. Must be mounted INSIDE `OntoverseApp` (it
 * reads the app-global shared selection + resolved config). Owns the details
 * drawer, a single-slot modal channel, the connect dialog, config mode, and the
 * active-graph pointer (zoom/settings targeting only — selection stays global).
 */
export function AppShellProvider({
  children,
  forceConfigMode = false,
}: Readonly<AppShellProviderProps>) {
  const config = useOntoverseConfig();
  const {
    selection,
    selectedItemIds,
    selectedCollectionNode,
    selectedConnection,
  } = useOntoverseContext();

  const features = config.features ?? DEFAULT_APP_CONFIG.features;
  const permissions = config.permissions ?? DEFAULT_APP_CONFIG.permissions;
  const messages = config.labels ?? DEFAULT_APP_CONFIG.labels;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [connectionDialog, setConnectionDialog] = useState<ConnectionDialogState>(
    CLOSED_CONNECTION_DIALOG,
  );
  const [configPanelOpen, setConfigPanelOpen] = useState(false);
  const [activeGraphId, setActiveGraphId] = useState<string | null>(null);

  // Config surfaces stay hidden unless intentionally unlocked via ?config=true
  // (or force-unlocked) AND the feature is enabled.
  const urlConfigFlag = useConfigQueryFlag();
  const configMode = (forceConfigMode || urlConfigFlag) && (features.config ?? true);

  const hasSelectedItem = selectedItemIds.length > 0;
  const hasSelectedCollection = selectedCollectionNode !== undefined;
  const hasSelectedConnection = selectedConnection !== undefined;

  // Auto-open the drawer when the shared selection resolves to a details-worthy
  // entity (never auto-closes — the user closes it explicitly).
  useEffect(() => {
    if (
      !drawerOpen &&
      shouldAutoOpenDrawer({
        hasSelectedItem,
        hasSelectedCollection,
        hasSelectedConnection,
      })
    ) {
      setDrawerOpen(true);
    }
  }, [drawerOpen, hasSelectedItem, hasSelectedCollection, hasSelectedConnection]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setDrawerOpen((o) => !o), []);

  const openModal = useCallback((id: string) => setActiveModal(id), []);
  const closeModal = useCallback(
    (id?: string) =>
      setActiveModal((current) => (id == null || current === id ? null : current)),
    [],
  );
  const isModalOpen = useCallback(
    (id: string) => activeModal === id,
    [activeModal],
  );

  const lastSelectedItemId =
    selection.lastSelected?.kind === "item"
      ? selection.lastSelected.itemId
      : undefined;
  // Collections are only connectable where they are selectable, so this stays
  // undefined otherwise and the dialog opens with an empty source.
  const lastSelectedCollectionId =
    config.graph.clickableCollections &&
    selection.lastSelected?.kind === "collection"
      ? selection.lastSelected.collectionId
      : undefined;
  const defaultConnectionType = config.connections
    ? resolveConnectionType(config.connections)?.id
    : undefined;

  const openConnectionDialog = useCallback<AppShellValue["openConnectionDialog"]>(
    (opts) => {
      setConnectionDialog(
        buildConnectionDialogState(opts, {
          lastSelectedItemId,
          lastSelectedCollectionId,
          // Prefer the explicitly-tracked active graph, else the engine's
          // most-recently-activated runtime (for a bare single-graph app).
          activeGraphId: activeGraphId ?? getActiveRuntime()?.graphId ?? null,
          defaultConnectionType,
        }),
      );
    },
    [
      lastSelectedItemId,
      lastSelectedCollectionId,
      activeGraphId,
      defaultConnectionType,
    ],
  );
  const closeConnectionDialog = useCallback(
    () => setConnectionDialog(CLOSED_CONNECTION_DIALOG),
    [],
  );

  // Never leave the config panel open once config mode is locked again.
  useEffect(() => {
    if (!configMode && configPanelOpen) setConfigPanelOpen(false);
  }, [configMode, configPanelOpen]);

  const openConfigPanel = useCallback(() => {
    if (configMode) setConfigPanelOpen(true);
  }, [configMode]);
  const closeConfigPanel = useCallback(() => setConfigPanelOpen(false), []);
  const toggleConfigPanel = useCallback(() => {
    if (configMode) setConfigPanelOpen((o) => !o);
  }, [configMode]);

  const value = useMemo<AppShellValue>(
    () => ({
      drawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      setDrawerOpen,
      activeModal,
      openModal,
      closeModal,
      isModalOpen,
      connectionDialog,
      openConnectionDialog,
      closeConnectionDialog,
      configMode,
      configPanelOpen,
      openConfigPanel,
      closeConfigPanel,
      toggleConfigPanel,
      activeGraphId,
      setActiveGraphId,
      features,
      permissions,
      messages,
    }),
    [
      drawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      activeModal,
      openModal,
      closeModal,
      isModalOpen,
      connectionDialog,
      openConnectionDialog,
      closeConnectionDialog,
      configMode,
      configPanelOpen,
      openConfigPanel,
      closeConfigPanel,
      toggleConfigPanel,
      activeGraphId,
      features,
      permissions,
      messages,
    ],
  );

  return (
    <AppShellContext.Provider value={value}>{children}</AppShellContext.Provider>
  );
}

/** Access the app-shell UI state. Throws if used outside an AppShellProvider. */
export function useAppShell(): AppShellValue {
  const ctx = useContext(AppShellContext);
  if (!ctx) {
    throw new Error("useAppShell must be used within an AppShellProvider");
  }
  return ctx;
}
