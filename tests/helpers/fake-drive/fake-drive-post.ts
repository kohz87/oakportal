import type { FakeReply, RecordedRequest } from "../fake-graph/fake-graph-types";
import { graphErrorReply } from "../fake-graph/graph-error-reply";
import type { FakeDrive } from "./fake-drive-types";
import { fakeItemJson } from "./fake-item-json";

export const UPLOAD_HOST = "https://upload.firm.sharepoint.example/session/";

// POST .../items/{parent}/children (a new folder; the conflict setting must be "fail" in the body; a name clash is 409) and
// .../items/{parent}:/{name}:/createUploadSession (the setting must be "fail" inside "item"; a clash shows at the last fragment, not here).
export function fakeDrivePost(drive: FakeDrive, request: RecordedRequest): FakeReply {
  const rest = request.path.slice(("/drives/" + drive.driveId + "/items/").length);
  const session = /^(.+?):\/(.+?):\/createUploadSession$/.exec(rest);
  if (session) {
    const parentId = session[1] === "root" ? drive.rootId : session[1]!;
    if (!drive.items.get(parentId)?.isFolder) return graphErrorReply(404, "itemNotFound");
    const item = (request.body as { item?: Record<string, unknown> } | undefined)?.item;
    if (item?.["@microsoft.graph.conflictBehavior"] !== "fail") return graphErrorReply(400, "conflictBehaviorMustBeFail");
    const id = "s" + (drive.sessions.size + 1) + "-" + Math.random().toString(36).slice(2, 8);
    drive.sessions.set(id, { parentId, name: session[2]!, total: 0, received: [], receivedBytes: 0 });
    return { json: { uploadUrl: UPLOAD_HOST + id, expirationDateTime: "2030-01-01T00:00:00Z" } };
  }
  const children = /^(.+?)\/children$/.exec(rest);
  const parentId = children ? (children[1] === "root" ? drive.rootId : children[1]!) : "";
  if (!children || !drive.items.get(parentId)) return graphErrorReply(404, "itemNotFound");
  const body = request.body as { name: string; "@microsoft.graph.conflictBehavior"?: string };
  if (body["@microsoft.graph.conflictBehavior"] !== "fail") return graphErrorReply(400, "conflictBehaviorMustBeFail");
  if (drive.find(parentId, body.name)) return graphErrorReply(409, "nameAlreadyExists");
  return { status: 201, json: fakeItemJson(drive, drive.addFolder(parentId, body.name)) };
}
