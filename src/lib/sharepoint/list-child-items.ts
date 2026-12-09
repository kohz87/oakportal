import { graphPages } from "@/lib/graph/graph-pages";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { driveItemsPath } from "./drive-items-path";
import { FOLDER_PAGE_SIZE, ITEM_SELECT, MAX_FOLDER_PAGES } from "./sharepoint-constants";

export interface ChildListing {
  items: DriveItem[];
  /** True when the folder holds more than the pages read. */
  truncated: boolean;
}

// The items directly in a folder, up to MAX_FOLDER_PAGES pages of 200. Graph pages by @odata.nextLink; only Graph's own addresses are followed.
// https://learn.microsoft.com/en-us/graph/api/driveitem-list-children ($select, $top and $orderby are supported; $filter is not)
export async function listChildItems(access: DriveAccess, parentId: string): Promise<ChildListing> {
  const path = driveItemsPath(access.driveId, parentId) + "/children?$top=" + FOLDER_PAGE_SIZE + "&$select=" + ITEM_SELECT;
  const items: DriveItem[] = [];
  let pages = 0;
  for await (const page of graphPages<DriveItem>(access.token, path, access.timing ?? {})) {
    items.push(...page.items);
    pages++;
    if (pages >= MAX_FOLDER_PAGES) return { items, truncated: page.nextLink !== null };
  }
  return { items, truncated: false };
}
