export {
  SelectionSource,
  createInitialSharedSelection,
  createInitialSharedSelection as createInitialOntoverseSelection,
  sharedSelectionReducer,
  connectionKey,
  sameConnection,
  buildGraphSelectionIndex,
  createEmptyGraphSelectionIndex,
  resolveSelectedCloneNodeIds,
  resolveSelectedCollectionNodeIds,
  resolveSelectedEdgeId,
  type EntityRef,
  type ConnectionSelection,
  type SharedSelection,
  type SharedSelectionAction,
  type GraphSelectionIndex,
  type IndexableItemNode,
  type IndexableCollectionNode,
  type IndexableEdge,
} from "./sharedSelection";

export {
  getCurrentSharedSelection,
  setCurrentSharedSelection,
} from "./appSelection";
