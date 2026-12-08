import { graphPages } from "./graph-pages";
import type { GraphRequestInit } from "./graph-request";

export interface GraphCollected<T> {
  items: T[];
  /** The @odata.deltaLink of the last page, when the query was a delta query that ran to its end. */
  deltaLink: string | null;
}

// Reads every page of a collection into one list, and returns the items and the @odata.deltaLink. For small lists only: everything is held
// in memory and nothing is kept if a later page fails. A long list (a first mailbox sync) uses graphPages and saves its place instead.
export async function graphCollect<T>(token: string, path: string, init: GraphRequestInit = {}): Promise<GraphCollected<T>> {
  const items: T[] = [];
  let deltaLink: string | null = null;
  for await (const page of graphPages<T>(token, path, init)) {
    items.push(...page.items);
    deltaLink = page.deltaLink;
  }
  return { items, deltaLink };
}
