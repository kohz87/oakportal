import type { FolderCrumb } from "@/lib/sharepoint/folder-crumb";

// A folder in the company's SharePoint dialog. linkable is false for the clients folder itself; linked is true for this company's current folder.
export interface LibraryFolder {
  id: string;
  name: string;
  linkable: boolean;
  linked: boolean;
}

// The folders in one folder of the library, one page of them. The trail runs from the library's top folder down to this one; crumbs above the
// clients folder are plain.
export interface LibraryListing {
  trail: FolderCrumb[];
  folder: { id: string; name: string };
  folders: LibraryFolder[];
  total: number;
  page: number;
  pageSize: number;
  truncated: boolean;
}

// A folder found by name, with the path of the folders it sits in.
export interface LibraryHit extends LibraryFolder {
  path: string;
}

export interface LibrarySearch {
  /** Every match kept; the browser shows them a page at a time, so turning a page does not search again. */
  hits: LibraryHit[];
  truncated: boolean;
}
