import type {
  FeatureFlags,
  PermissionsConfig,
  MessagesConfig,
} from "@ontoverse/core";

/** State of the (single) connection-create dialog. */
export interface ConnectionDialogState {
  open: boolean;
  /** Which configured connection type is being created (id into config.connections.types). */
  connectionType?: string;
  /** Source item id, resolved from the shared selection unless explicitly provided. */
  sourceId?: number;
  /** Optional pre-filled target item id. */
  targetId?: number;
  /**
   * The graph the dialog was launched from. Recorded so that, after a successful
   * create, that graph can zoom to the new connection (other graphs resolve it
   * from the shared selection on their own).
   */
  launchGraphId?: string;
}

/**
 * App-level UI state shared across every graph and visual component. Selection
 * itself lives in `OntoverseApp` (app-global, id-based); this layer owns the
 * surrounding chrome state: the details drawer, a single-slot modal channel,
 * the connect dialog, config mode, and the active graph (for zoom/settings
 * targeting only — never for selection, which is global).
 */
export interface AppShellValue {
  // --- Right details drawer ---
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;

  // --- Single-slot modal channel (welcome/custom dialogs) ---
  activeModal: string | null;
  openModal: (id: string) => void;
  closeModal: (id?: string) => void;
  isModalOpen: (id: string) => boolean;

  // --- Connect dialog ---
  connectionDialog: ConnectionDialogState;
  /** Open the connect dialog; unset fields resolve from the shared selection + active graph. */
  openConnectionDialog: (opts?: Partial<Omit<ConnectionDialogState, "open">>) => void;
  closeConnectionDialog: () => void;

  // --- Config mode (gated by ?config=true + features.config) ---
  /** True when config surfaces are unlocked (`?config=true` and features.config). */
  configMode: boolean;
  /** Whether the config/settings panel is currently open. */
  configPanelOpen: boolean;
  openConfigPanel: () => void;
  closeConfigPanel: () => void;
  toggleConfigPanel: () => void;

  // --- Active graph: last interacted; targets zoom/runtime-settings only ---
  activeGraphId: string | null;
  setActiveGraphId: (id: string | null) => void;

  // --- Resolved config surfaces (with domain-neutral defaults) ---
  features: FeatureFlags;
  permissions: PermissionsConfig;
  messages: MessagesConfig;
}

export interface AppShellProviderProps {
  children: React.ReactNode;
  /**
   * Force config surfaces unlocked regardless of the URL (for tests/embedding).
   * Normally config mode is unlocked by `?config=true` in the URL.
   */
  forceConfigMode?: boolean;
}
