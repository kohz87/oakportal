import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import type { FolderCrumb } from "@/lib/sharepoint/folder-crumb";
import { loadLibraryLabel } from "./load-library-label";
import type { OpenSharePoint } from "./open-sharepoint";

// Most folders walked up through; a deeper path is cut short rather than read to the top.
const MAX_STEPS = 30;

// The folders from the library's top folder down to this folder: the top folder first (named by loadLibraryLabel, with the ID "root"), this folder
// last. A folder with no parent ID is the top folder itself. A parent that is gone ends the walk, so the trail is what could be read.
export async function loadFolderTrail(access: OpenSharePoint, folder: DriveItem): Promise<FolderCrumb[]> {
  const root: FolderCrumb = { id: "root", name: await loadLibraryLabel(access) };
  if (!folder.parentReference?.id) return [root];
  const above: FolderCrumb[] = [];
  let current = folder;
  for (let step = 0; step < MAX_STEPS; step++) {
    // A folder that sits directly in the library's top folder has a path ending "root:"; its parent is the top folder, which is already the first crumb.
    if (current.parentReference?.path?.endsWith("root:") || !current.parentReference?.id) break;
    const parent = await getDriveItem(access, current.parentReference.id);
    if (!parent || !parent.parentReference?.id) break;
    above.unshift({ id: parent.id, name: parent.name });
    current = parent;
  }
  return [root, ...above, { id: folder.id, name: folder.name }];
}
