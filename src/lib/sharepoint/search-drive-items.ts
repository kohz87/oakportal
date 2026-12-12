import { graphPages } from "@/lib/graph/graph-pages";
import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { driveItemsPath } from "./drive-items-path";
import type { ChildListing } from "./list-child-items";
import { FOLDER_PAGE_SIZE, ITEM_SELECT } from "./sharepoint-constants";

// Search reads at most this many pages of hits (200 a page), so a common word cannot run on forever.
const SEARCH_PAGES = 2;

// The items in a folder and everything below it whose name matches the query.
// https://learn.microsoft.com/en-us/graph/api/driveitem-search (the search is on the folder's own path; a hit may lack parentReference.path)
export async function searchDriveItems(access: DriveAccess, folderId: string, query: string): Promise<ChildListing> {
  // An apostrophe is doubled for OData, then the text is percent-encoded. encodeURIComponent leaves ' alone, which is why it is doubled first.
  const escaped = encodeURIComponent(query.replace(/'/g, "''"));
  const path = driveItemsPath(access.driveId, folderId) + "/search(q='" + escaped + "')?$top=" + FOLDER_PAGE_SIZE + "&$select=" + ITEM_SELECT;
  const items: DriveItem[] = [];
  let pages = 0;
  for await (const page of graphPages<DriveItem>(access.token, path, access.timing ?? {})) {
    items.push(...page.items);
    pages++;
    if (pages >= SEARCH_PAGES) return { items, truncated: page.nextLink !== null };
  }
  return { items, truncated: false };
}
