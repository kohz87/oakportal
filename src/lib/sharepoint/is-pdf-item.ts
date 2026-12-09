import type { DriveItem } from "./drive-item-types";

// A file whose name says PDF (the bytes are checked again before anything is signed).
export function isPdfItem(item: DriveItem): boolean {
  return item.file !== undefined && /\.pdf$/i.test(item.name);
}
