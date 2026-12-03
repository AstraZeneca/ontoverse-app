/**
 * Typed items client. Reads the configured graph-data and node endpoints
 * (`config.api.items` / `config.api.node`) so callers never hardcode fetch
 * paths. Returns the raw JSON payload; the composing app shapes/enriches it.
 */
export interface ItemsClientOptions {
  /** Endpoint returning the graph dataset (from `config.api.items`). */
  itemsEndpoint: string;
  /** Endpoint for node mutations (from `config.api.node`). */
  nodeEndpoint: string;
  /** Custom fetch implementation (defaults to the global `fetch`). */
  fetchImpl?: typeof fetch;
}

export interface FetchGraphOptions {
  /** When false, appends `?useCache=false` to bypass the server cache. */
  useCache?: boolean;
}

export interface ItemsClient {
  /** Fetch the raw graph payload (e.g. `{ graphDataResult }`). */
  fetchGraph<T = unknown>(options?: FetchGraphOptions): Promise<T>;
  /** Delete a node by its id. */
  deleteNode(id: number): Promise<void>;
}

export function createItemsClient(options: ItemsClientOptions): ItemsClient {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch?.bind(globalThis);

  return {
    async fetchGraph<T = unknown>(opts?: FetchGraphOptions): Promise<T> {
      if (!fetchImpl) throw new Error("No fetch implementation available.");
      const useCache = opts?.useCache !== false;
      const url = useCache
        ? options.itemsEndpoint
        : `${options.itemsEndpoint}?useCache=false`;
      const res = await fetchImpl(url);
      const parsed = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          (parsed as { error?: string })?.error ||
            res.statusText ||
            "Failed to load graph data",
        );
      }
      return parsed as T;
    },

    async deleteNode(id: number): Promise<void> {
      if (!fetchImpl) throw new Error("No fetch implementation available.");
      const res = await fetchImpl(`${options.nodeEndpoint}?id=${id}`, {
        method: "DELETE",
      });
      const parsed = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          (parsed as { error?: string })?.error || res.statusText || "Delete failed",
        );
      }
    },
  };
}
