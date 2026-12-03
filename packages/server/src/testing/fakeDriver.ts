import type { Driver } from "neo4j-driver";

/** A recorded query run against the fake driver. */
export interface RecordedRun {
  cypher: string;
  params: Record<string, unknown>;
}

/** Minimal Neo4j record stand-in exposing `get(field)`. */
export function fakeRecord(map: Record<string, unknown>) {
  return { get: (key: string) => map[key] };
}

export interface FakeDriverOptions {
  /**
   * Called for every `tx.run`/`session.run`. Return an array of records (each a
   * `fakeRecord`), or an `Error` instance to make that run reject (simulating a
   * failed statement, which rolls back the enclosing transaction).
   */
  onRun?: (cypher: string, params: Record<string, unknown>) => unknown[] | Error;
}

export interface FakeDriverHandle {
  driver: Driver;
  runs: RecordedRun[];
  closedSessions: number;
}

/** Minimal transaction stand-in exposing a single `run`. */
interface FakeTransaction {
  run: (cypher: string, params?: Record<string, unknown>) => Promise<{ records: unknown[] }>;
}

/**
 * Build an in-memory fake `Driver` for unit tests. A single transaction object
 * is shared across all `tx.run` calls inside one `executeRead`/`executeWrite`,
 * so multi-statement atomicity can be asserted (and a throwing run rejects the
 * whole `executeWrite`, mimicking rollback).
 */
export function makeFakeDriver(options: FakeDriverOptions = {}): FakeDriverHandle {
  const handle: FakeDriverHandle = {
    runs: [],
    closedSessions: 0,
    driver: undefined as unknown as Driver,
  };

  const run = async (cypher: string, params: Record<string, unknown> = {}) => {
    handle.runs.push({ cypher, params });
    const result = options.onRun?.(cypher, params);
    if (result instanceof Error) throw result;
    return { records: result ?? [] };
  };

  const makeTx = (): FakeTransaction => ({ run });

  const session = () => {
    const tx = makeTx();
    return {
      executeRead: async (work: (tx: FakeTransaction) => unknown) => work(tx),
      executeWrite: async (work: (tx: FakeTransaction) => unknown) => work(tx),
      run,
      close: async () => {
        handle.closedSessions += 1;
      },
    };
  };

  handle.driver = { session } as unknown as Driver;
  return handle;
}
