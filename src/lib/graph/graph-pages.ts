import { GRAPH_MAX_PAGES, PAGE_LIMIT_CODE } from "./graph-constants";
import { assertGraphUrl } from "./assert-graph-url";
import { GraphError } from "./graph-error";
import { graphJson } from "./graph-json";
import type { GraphRequestInit } from "./graph-request";

export interface GraphPage<T> {
  items: T[];
  /** The address of the next page (checked to be on Graph), or null on the last page. A caller can save it and start again there. */
  nextLink: string | null;
  /** The @odata.deltaLink, on the last page of a delta query. */
  deltaLink: string | null;
}

interface RawPage<T> {
  value?: T[];
  "@odata.nextLink"?: string;
  "@odata.deltaLink"?: string;
}

// Reads a collection one page at a time. The caller handles (and can save its place after) each page before the next request is made.
// start is a path, or a nextLink or deltaLink saved earlier. Every next address is checked to be on Graph before it is handed out, so
// a saved one is safe to call later. At most GRAPH_MAX_PAGES pages in one run; a caller that saves nextLink can carry on in the next run.
// https://learn.microsoft.com/en-us/graph/api/message-delta
export async function* graphPages<T>(token: string, start: string, init: GraphRequestInit = {}): AsyncGenerator<GraphPage<T>, void, undefined> {
  let next: string | null = start;
  for (let pages = 0; next !== null; pages++) {
    if (pages >= GRAPH_MAX_PAGES) throw new GraphError(502, "Microsoft Graph returned too many pages.", PAGE_LIMIT_CODE);
    const raw: RawPage<T> | undefined = await graphJson<RawPage<T>>(token, next, init);
    const link: string | undefined = raw?.["@odata.nextLink"];
    const delta: string | undefined = raw?.["@odata.deltaLink"];
    next = link === undefined ? null : assertGraphUrl(link);
    yield { items: raw?.value ?? [], nextLink: next, deltaLink: next === null && delta !== undefined ? assertGraphUrl(delta) : null };
  }
}
