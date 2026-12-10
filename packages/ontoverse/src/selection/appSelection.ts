import {
  createInitialSharedSelection,
  type SharedSelection,
} from "./sharedSelection";

/**
 * App-level holder for the current shared selection.
 *
 * Selection is intentionally app-global (shared across every graph and view), so
 * an app-level singleton is the correct home. The imperative engine reads this
 * when it needs the current selection outside a React render (e.g. re-applying
 * collection highlight during a zoom pass). React components own the selection
 * via controlled state and push it here through {@link setCurrentSharedSelection}
 * whenever it changes.
 */
let current: SharedSelection = createInitialSharedSelection();

export function getCurrentSharedSelection(): SharedSelection {
  return current;
}

export function setCurrentSharedSelection(selection: SharedSelection): void {
  current = selection;
}
