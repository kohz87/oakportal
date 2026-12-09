import type { DriveItem } from "./drive-item-types";

// How many characters the item's path has inside the library ("/Clients/ZZ Test/Signed documents" is 33), or null when Graph did not say where it is.
// parentReference.path is percent-encoded and starts "/drives/{id}/root:": https://learn.microsoft.com/en-us/graph/api/resources/itemreference
export function libraryPathLength(item: DriveItem): number | null {
  const parent = item.parentReference?.path;
  if (!parent) return null;
  try {
    const inside = decodeURIComponent(parent).replace(/^\/drives\/[^/]+\/root:/, "");
    return inside.length + 1 + item.name.length;
  } catch {
    return null;
  }
}
