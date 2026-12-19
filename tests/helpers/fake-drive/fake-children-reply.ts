import type { FakeReply, RecordedRequest } from "../fake-graph/fake-graph-types";
import type { FakeDrive } from "./fake-drive-types";
import { fakeItemJson } from "./fake-item-json";

// A folder's children, in pages as Graph does it when $top is given: each page but the last carries an @odata.nextLink with a $skiptoken (the offset).
export function fakeChildrenReply(drive: FakeDrive, folderId: string, request: RecordedRequest): FakeReply {
  const all = drive.children(folderId).map((child) => fakeItemJson(drive, child));
  const top = Number(request.query.get("$top"));
  if (!(top > 0)) return { json: { value: all } };
  const from = Number(request.query.get("$skiptoken")) || 0;
  const next = from + top;
  const link = "https://graph.microsoft.com/v1.0" + request.path + "?$top=" + top + "&$skiptoken=" + next;
  return { json: { value: all.slice(from, next), ...(next < all.length ? { "@odata.nextLink": link } : {}) } };
}
