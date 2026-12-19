import type { FakeReply, RecordedRequest } from "../fake-graph/fake-graph-types";
import { graphErrorReply } from "../fake-graph/graph-error-reply";
import type { FakeDrive } from "./fake-drive-types";
import { fakeChildrenReply } from "./fake-children-reply";
import { fakeItemJson } from "./fake-item-json";

export const DOWNLOAD_HOST = "https://download.firm.sharepoint.example/dl/";

// GET /drives/{d}/items/{id}, /items/{id}/children, /items/{parent}:/{name}, /items/{id}/search(q=...) and /items/{id}/content (a 302 to the download host).
export function fakeDriveGet(drive: FakeDrive, request: RecordedRequest): FakeReply {
  const rest = request.path.slice(("/drives/" + drive.driveId + "/items/").length);
  const notFound = graphErrorReply(404, "itemNotFound");
  const byName = /^(.+?):\/(.+)$/.exec(rest);
  if (byName) {
    const parent = drive.items.get(byName[1] === "root" ? drive.rootId : byName[1]!);
    const found = parent && drive.find(parent.id, byName[2]!);
    return found ? { json: fakeItemJson(drive, found) } : notFound;
  }
  const search = /^([^/]+)\/search\(q='(.*)'\)$/.exec(rest);
  if (search) {
    // The worst Graph could do: name matches from the WHOLE library, and a parentReference without a path.
    const term = decodeURIComponent(search[2]!).replace(/''/g, "'").toLowerCase();
    const value = [...drive.items.values()]
      .filter((entry) => entry.parentId !== null && entry.name.toLowerCase().includes(term))
      .map((entry) => ({ ...fakeItemJson(drive, entry), parentReference: { driveId: drive.driveId, id: entry.parentId } }));
    return { json: { value } };
  }
  const kind = /\/(children|content)$/.exec(rest)?.[1];
  const id = kind ? rest.slice(0, -(kind.length + 1)) : rest;
  const item = drive.items.get(id === "root" ? drive.rootId : id);
  if (!item) return notFound;
  if (kind === "children") return fakeChildrenReply(drive, item.id, request);
  if (kind === "content") return { status: 302, headers: { Location: DOWNLOAD_HOST + item.id } };
  return { json: fakeItemJson(drive, item) };
}
