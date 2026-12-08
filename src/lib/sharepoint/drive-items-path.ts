// The Graph path of one item of a drive, by IDs ("root" is the library's top folder).
export function driveItemsPath(driveId: string, itemId: string): string {
  return "/drives/" + encodeURIComponent(driveId) + "/items/" + encodeURIComponent(itemId);
}
