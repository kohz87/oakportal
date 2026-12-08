import type { FakeDrive, FakeItem } from "./fake-drive-types";

let counter = 0;

// An empty library: just the root folder. Names are matched without regard to case, as SharePoint does.
export function newFakeDrive(driveId = "drive-1"): FakeDrive {
  const items = new Map<string, FakeItem>();
  const rootId = "root-" + driveId;
  items.set(rootId, { id: rootId, name: "root", parentId: null, isFolder: true, bytes: new Uint8Array(), app: "" });
  const drive: FakeDrive = {
    driveId,
    rootId,
    items,
    sessions: new Map(),
    loseReplyFor: new Set(),
    find: (parentId, name) => [...items.values()].find((item) => item.parentId === parentId && item.name.toLowerCase() === name.toLowerCase()),
    children: (parentId) => [...items.values()].filter((item) => item.parentId === parentId),
    addFolder(parentId, name) {
      const item: FakeItem = { id: "item-" + ++counter, name, parentId, isFolder: true, bytes: new Uint8Array(), app: "" };
      items.set(item.id, item);
      return item;
    },
    addFile(parentId, name, bytes, app = "") {
      const item: FakeItem = { id: "item-" + ++counter, name, parentId, isFolder: false, bytes, app };
      items.set(item.id, item);
      return item;
    },
    pathOf(item) {
      const names: string[] = [];
      for (let at = item; at.parentId !== null; at = items.get(at.parentId)!) names.unshift(at.name);
      return "/" + names.join("/");
    },
    folderAt(path) {
      let at: FakeItem | undefined = items.get(rootId);
      for (const name of path.split("/").filter(Boolean)) at = at && drive.find(at.id, name);
      return at?.isFolder ? at : undefined;
    },
  };
  return drive;
}
