import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { itemPathOf } from "./item-path-of";

// True when the item is the root folder or sits somewhere under it. The check is on whole path segments: "/clients/zz test" does not contain
// "/clients/zz test two". An item whose path is unknown is outside.
export function isInsideRoot(item: DriveItem, root: DriveItem, rootPath: string): boolean {
  if (item.id === root.id) return true;
  const path = itemPathOf(item);
  return path !== null && path.startsWith(rootPath + "/");
}
