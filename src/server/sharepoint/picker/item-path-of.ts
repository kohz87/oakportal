import type { DriveItem } from "@/lib/sharepoint/drive-item-types";

// The full path of an item, decoded and lower case ("/drives/d1/root:/clients/zz test pte. ltd./deed.pdf"), or null when Graph gave no parent path.
// parentReference.path is percent-encoded: https://learn.microsoft.com/en-us/graph/api/resources/itemreference
export function itemPathOf(item: DriveItem): string | null {
  const parent = item.parentReference?.path;
  if (!parent) return null;
  try {
    return (decodeURIComponent(parent) + "/" + item.name).toLowerCase();
  } catch {
    return null;
  }
}
