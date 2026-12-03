/**
 * Client-free model entry point (`@ontoverse/core/model`).
 *
 * The canonical, domain-neutral graph data model: semantic {@link NodeKind}/
 * {@link EdgeKind} enums plus the graph data types. Free of any React ("use
 * client") code, so it is safe to import from server code (API routes, Neo4j
 * data adapters) as well as client components.
 */
export { NodeKind, EdgeKind } from "./GraphDataModel";
export type {
  GraphData,
  RichGraphData,
  GraphNodeType,
  CollectionNodeType,
  BranchNodeByD3,
  Edge,
  EdgeFromServer,
  EdgeByd3,
  TreeNode,
  BasicItemNode,
  LinkType,
  NodeSelection,
  Size,
  OntoverseMapData,
} from "./GraphDataModel";
