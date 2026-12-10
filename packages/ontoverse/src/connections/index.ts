/**
 * Typed API clients + connection events — the one place views read/write graph
 * data and learn about connection mutations. Domain-neutral and config-driven.
 */
export {
  CONNECTION_EVENT_NAMES,
  dispatchConnectionEvent,
  onConnectionEvent,
  type ConnectionEventAction,
  type ConnectionEventDetail,
} from "./connectionEvents";

export {
  createConnectionClient,
  type ConnectionClient,
  type ConnectionClientOptions,
  type CreateConnectionInput,
  type UpdateConnectionInput,
  type DeleteConnectionInput,
} from "./connectionClient";

export {
  createItemsClient,
  type ItemsClient,
  type ItemsClientOptions,
  type FetchGraphOptions,
} from "./itemsClient";
