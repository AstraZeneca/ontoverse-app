import { NextResponse } from "next/server";
import graphData from "@/lib/fixture/graphData.json";

/**
 * The starter has no live database — it serves a static sample graph so the
 * example runs with zero infra. In a real verse this route would use
 * `createItemsRoute` from `@ontoverse/server` to run a
 * schema-safe Neo4j query and adapt the records to this same
 * `{ graphDataResult }` payload.
 */
export async function GET() {
  return NextResponse.json(graphData);
}
