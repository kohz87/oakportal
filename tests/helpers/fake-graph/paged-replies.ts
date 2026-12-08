import type { FakeReply, RecordedRequest } from "./fake-graph-types";

// A handler that answers a collection in pages: each page but the last carries @odata.nextLink (on Graph, with $skiptoken=<page>), the last
// carries @odata.deltaLink when one is given. Pass the route's own path so the links point back at it.
export function pagedReplies(path: string, pages: readonly (readonly unknown[])[], deltaLink?: string): (request: RecordedRequest) => FakeReply {
  return (request) => {
    const index = Number(request.query.get("$skiptoken") ?? "0");
    const last = index >= pages.length - 1;
    return {
      json: {
        value: pages[index] ?? [],
        ...(last ? (deltaLink === undefined ? {} : { "@odata.deltaLink": deltaLink }) : { "@odata.nextLink": "https://graph.microsoft.com/v1.0" + path + "?$skiptoken=" + (index + 1) }),
      },
    };
  };
}
