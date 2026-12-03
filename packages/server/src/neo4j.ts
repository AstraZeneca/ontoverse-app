/**
 * Thin Neo4j helpers used by the route factories. Kept framework-agnostic:
 * routes return Web-standard `Response` objects so the same factories back Next
 * App Router handlers or any Web server.
 */
import type {
  Driver,
  ManagedTransaction,
  QueryResult,
  Record as Neo4jRecord,
} from "neo4j-driver";

/** A driver source: a driver, or a (possibly async) factory returning one. */
export type DriverFactory = () => Driver | Promise<Driver>;

/** Resolve a driver from a factory (supports async connectivity verification). */
export async function resolveDriver(factory: DriverFactory): Promise<Driver> {
  return factory();
}

/** Run a read query in a read transaction and return its records. */
export async function runReadQuery(
  driver: Driver,
  cypher: string,
  params: Record<string, unknown> = {},
): Promise<Neo4jRecord[]> {
  const session = driver.session({ defaultAccessMode: "READ" });
  try {
    const result = await session.executeRead((tx) => tx.run(cypher, params));
    return result.records;
  } finally {
    await session.close();
  }
}

/**
 * Run `work` inside a single write transaction. All statements issued on the
 * transaction commit or roll back together — this is what makes bidirectional
 * connection create/update/delete atomic.
 */
export async function runWriteTransaction<T>(
  driver: Driver,
  work: (tx: ManagedTransaction) => Promise<T>,
): Promise<T> {
  const session = driver.session({ defaultAccessMode: "WRITE" });
  try {
    return await session.executeWrite(work);
  } finally {
    await session.close();
  }
}

/** Coerce a Neo4j value (number or `{low}` Integer) to a JS number, else 0. */
export function toNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (
    value !== null &&
    typeof value === "object" &&
    "low" in value &&
    typeof (value as { low: unknown }).low === "number"
  ) {
    return (value as { low: number }).low;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Read the `count(r)`-style deleted count from a write result's first record. */
export function readDeletedCount(result: QueryResult, field = "deleted"): number {
  const record = result.records[0];
  if (!record) return 0;
  return toNumber(record.get(field));
}

/** Build a JSON `Response` with the given status. */
export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** Extract an error message from an unknown thrown value. */
export function errorMessage(error: unknown, fallback = "Internal server error"): string {
  return error instanceof Error ? error.message : fallback;
}
