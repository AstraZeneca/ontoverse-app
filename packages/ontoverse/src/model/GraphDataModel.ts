export interface OntoverseMapData {
  nodes: unknown[];
  links: unknown[];
}

export interface Size {
  w: number;
  h: number;
}

export interface EdgeFromServer {
  id: number;
  type: EdgeKind;
  /** Config connection type id for custom edges (e.g. "LINK"). */
  connectionType?: string;
  source: number;
  target: number;
  value: number;
  weight: number;
  /**
   * App-defined relationship properties (JSON-safe), e.g. `createdBy`. Opaque
   * to the engine; the composing app parses whatever it stored.
   */
  properties?: Record<string, unknown>;
}

export interface Edge {
  id: number;
  type: EdgeKind;
  /** Config connection type id for custom edges (e.g. "LINK"). */
  connectionType?: string;
  source: BranchNodeByD3<unknown, unknown>;
  target: BranchNodeByD3<unknown, unknown>;
  value: number;
  weight: number;
  /** App-defined relationship properties; see {@link EdgeFromServer.properties}. */
  properties?: Record<string, unknown>;
  /** Drawn client-side since the last data load; carries no stored properties yet. */
  pending?: boolean;
  /**
   * The graph also holds the opposite edge, and this one stands in for both:
   * the pair is drawn as a single line with an arrow at each end.
   */
  bidirectional?: boolean;
}

export interface GraphNodeType<TProps = unknown> {
  typeNumber: NodeKind;
  id: number;
  graphLevel: number;
  group: string;
  color: string;
  linkedNodeIds: string[];
  title: string;
  label: string;
  titleInLines: string[] | string;
  year?: string;
  props: TProps;
  collectionLeaf?: boolean;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface CollectionNodeType<TCollectionProps = unknown>
  extends GraphNodeType<TCollectionProps> {
  collectionLeaf?: boolean;
  fx?: number;
  fy?: number;
}

export type GraphData<
  TItemProps = unknown,
  TCollectionProps = unknown,
> = {
  treeNode: TreeNode<TItemProps, TCollectionProps> | undefined;
  nodes: GraphNodeType<TItemProps | TCollectionProps>[];
  collectionNodes: CollectionNodeType<TCollectionProps>[];
  itemNodes: GraphNodeType<TItemProps>[];
  cloneNodes: GraphNodeType<TItemProps>[];
  edges: Array<EdgeFromServer | Edge>;
  edgesToSend: EdgeFromServer[];
};

export type RichGraphData<
  TItemProps = unknown,
  TCollectionProps = unknown,
> = {
  nodes: BranchNodeByD3<TItemProps, TCollectionProps>[];
  itemNodes: BranchNodeByD3<TItemProps, TCollectionProps>[];
};

export interface LinkType {
  id: number;
  start: number;
  end: number;
  type: string;
  properties: unknown;
}

export interface TreeNode<
  TItemProps = unknown,
  TCollectionProps = unknown,
> extends CollectionNodeType<TCollectionProps> {
  typeNumber: number;
  id: number;
  collectionLeaf: boolean;
  children?: (TreeNode<TItemProps, TCollectionProps> | BasicItemNode)[];
  value?: number;
}

export interface BasicItemNode {
  typeNumber: number;
  id: number;
  value: number;
}

export interface NodeSelection {
  lastSelected: boolean;
  selected: boolean;
  /** End of the currently selected connection: drawn with the connection's glow. */
  connectionEndpoint?: boolean;
}

export interface BranchNodeByD3<
  TItemProps = unknown,
  TCollectionProps = unknown,
> extends NodeSelection {
  data: GraphNodeType<TItemProps | TCollectionProps>;
  depth: number;
  height: number;
  parent: BranchNodeByD3<TItemProps, TCollectionProps>;
  children: BranchNodeByD3<TItemProps, TCollectionProps>[];
  r: number;
  value: number;
  x: number;
  y: number;
}

export interface EdgeByd3 {
  id: number;
  source: BranchNodeByD3<unknown, unknown>;
  target: BranchNodeByD3<unknown, unknown>;
  type: EdgeKind;
  connectionType?: string;
  value: number;
  weight: number;
}

/**
 * Semantic edge categories used by the engine. These are domain-neutral: they
 * describe the ROLE of an edge, not any app's Neo4j relationship-type string.
 * The concrete DB relationship names (e.g. an app's membership/hierarchy or a
 * custom user-created link) live in `Config.schema`/`Config.connections` and are
 * translated to these kinds at the app's data-adapter boundary.
 */
export enum EdgeKind {
  /** Similarity link between items across different collections. */
  SIMILARITY_CROSS = "SIMILARITY_CROSS",
  /** Structural membership: an item/collection belongs to a collection. */
  MEMBERSHIP = "MEMBERSHIP",
  /** Similarity link between items within the same collection. */
  SIMILARITY_WITHIN = "SIMILARITY_WITHIN",
  /** Synthetic link drawn between clone nodes of the same item. */
  CLONE_LINK = "CLONE_LINK",
  /** Structural hierarchy: a collection is a parent of a sub-collection. */
  HIERARCHY = "HIERARCHY",
  /** User-created custom connection (a configured connection type). */
  CUSTOM_CONNECTION = "CUSTOM_CONNECTION",
}

export enum NodeKind {
  Collection = 1,
  Item = 2,
  Clone = 3,
}
