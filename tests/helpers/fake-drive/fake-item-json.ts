import { quickXorHash } from "../../../src/lib/sharepoint/quick-xor-hash";
import type { FakeDrive, FakeItem } from "./fake-drive-types";

// A driveItem as Graph answers it: parentReference.path is percent-encoded and starts "/drives/{id}/root:"; a file carries its quickXorHash (base64).
export function fakeItemJson(drive: FakeDrive, item: FakeItem) {
  const parent = item.parentId === null ? null : drive.items.get(item.parentId)!;
  const parentPath = parent === null ? undefined : "/drives/" + drive.driveId + "/root:" + (parent.parentId === null ? "" : drive.pathOf(parent).split("/").map(encodeURIComponent).join("/"));
  return {
    id: item.id,
    name: item.name,
    webUrl: "https://firm.sharepoint.example/sites/clients/Shared%20Documents" + drive.pathOf(item).split("/").map(encodeURIComponent).join("/"),
    size: item.bytes.byteLength,
    ...(item.isFolder ? { folder: { childCount: drive.children(item.id).length } } : { file: { mimeType: "application/pdf", hashes: { quickXorHash: quickXorHash(item.bytes) } } }),
    parentReference: parent === null ? undefined : { driveId: drive.driveId, id: parent.id, path: parentPath },
    ...(item.app ? { createdBy: { application: { id: item.app } } } : {}),
  };
}
