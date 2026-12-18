import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { isPdfItem } from "@/lib/sharepoint/is-pdf-item";
import { searchDriveItems } from "@/lib/sharepoint/search-drive-items";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { refuseOnSharePointFailure } from "../refuse-on-sharepoint-failure";
import { pickerSearchSchema } from "../schemas";
import { isInsideRoot } from "./is-inside-root";
import { itemPathOf } from "./item-path-of";
import { loadPickerRoot } from "./load-picker-root";
import { pickerCompanyId } from "./picker-company-id";

export interface PickerHit {
  id: string;
  name: string;
  size: number | null;
  /** Folder the file sits in; null when it is the searched folder. */
  folderName: string | null;
}

export interface PickerSearch {
  /** Every match kept, by name; the browser shows them a page at a time, so turning a page does not search again. */
  hits: PickerHit[];
  truncated: boolean;
}

// Most results a search returns, and most parent folders it reads to prove where a hit sits.
const MAX_RESULTS = 200;
const MAX_PARENT_READS = 50;

// Searches the PDFs in the folder a person chose (or the one browsing starts in) and everything below it. Only what can be proved
// to sit inside that folder (and inside the folder the person may browse from) is returned; anything unprovable is dropped. Read only: nothing is audited.
export async function searchPickerFolder(ctx: Ctx, input: unknown): Promise<PickerSearch> {
  const { envelopeId, companyId, folderItemId, query } = parseOrThrow(pickerSearchSchema, input);
  const { access, root, rootPath, start } = await loadPickerRoot(ctx, await pickerCompanyId(ctx, { envelopeId, companyId }));
  const folder = !folderItemId || folderItemId === start.id ? start : await refuseOnSharePointFailure(() => getDriveItem(access, folderItemId));
  if (!folder?.folder || !isInsideRoot(folder, root, rootPath)) throw new ConflictError("That folder is not available here.");
  // The top folder's own path is rootPath; any other folder that passed isInsideRoot has a path.
  const folderPath = itemPathOf(folder) ?? rootPath;
  const found = await refuseOnSharePointFailure(() => searchDriveItems(access, folder.id, query));
  let truncated = found.truncated;
  const parents = new Map<string, DriveItem | null>();
  let parentReads = 0;
  // The folder name from a hit's own path: its last segment, decoded (the path is percent-encoded).
  const folderNameFromPath = (item: DriveItem): string => {
    const raw = item.parentReference?.path ?? "";
    return decodeURIComponent(raw.slice(raw.lastIndexOf("/") + 1));
  };
  const hits: PickerHit[] = [];
  const toHit = (item: DriveItem, folderName: string | null): PickerHit => ({ id: item.id, name: item.name, size: item.size ?? null, folderName });
  for (const item of found.items.filter(isPdfItem)) {
    if (hits.length >= MAX_RESULTS) {
      truncated = true;
      break;
    }
    const parentId = item.parentReference?.id;
    if (itemPathOf(item) !== null) {
      if (isInsideRoot(item, folder, folderPath)) hits.push(toHit(item, parentId === folder.id ? null : folderNameFromPath(item)));
      continue;
    }
    // No path from Graph: the hit is in the searched folder itself, or its parent folder is read (once per parent) and checked the same way.
    if (!parentId) continue;
    if (parentId === folder.id) {
      hits.push(toHit(item, null));
      continue;
    }
    let parent = parents.get(parentId);
    if (parent === undefined) {
      if (parentReads >= MAX_PARENT_READS) {
        truncated = true;
        continue;
      }
      parentReads++;
      parent = await refuseOnSharePointFailure(() => getDriveItem(access, parentId));
      parents.set(parentId, parent);
    }
    if (parent?.folder && isInsideRoot(parent, folder, folderPath)) hits.push(toHit(item, parent.name));
  }
  hits.sort((a, b) => a.name.localeCompare(b.name));
  return { hits, truncated };
}
