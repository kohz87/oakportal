import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { PICKER_PAGE_SIZE } from "@/lib/paging/picker-page-size";
import { slicePage } from "@/lib/paging/slice-page";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import type { FolderCrumb } from "@/lib/sharepoint/folder-crumb";
import { isPdfItem } from "@/lib/sharepoint/is-pdf-item";
import { listChildItems } from "@/lib/sharepoint/list-child-items";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadFolderTrail } from "../load-folder-trail";
import { refuseOnSharePointFailure } from "../refuse-on-sharepoint-failure";
import { pickerListSchema } from "../schemas";
import { isInsideRoot } from "./is-inside-root";
import { loadPickerRoot } from "./load-picker-root";
import { pickerCompanyId } from "./picker-company-id";

export interface PickerEntry {
  id: string;
  name: string;
  kind: "folder" | "pdf";
  size: number | null;
}

export interface PickerListing {
  folder: { id: string; name: string };
  /** The path from the library's top folder to this folder; crumbs above the folder the person may browse from are plain text. Empty when not asked for. */
  trail: FolderCrumb[];
  /** One page of the folder's entries, folders first. */
  entries: PickerEntry[];
  total: number;
  page: number;
  pageSize: number;
  /** True when the folder holds more than was read. */
  truncated: boolean;
}

// The folders and PDFs directly in one folder the person may browse (the top, or a folder under it), one page at a time. With no folder named it is
// the folder browsing starts in. Anything else is refused.
export async function listPickerFolder(ctx: Ctx, input: unknown): Promise<PickerListing> {
  const { envelopeId, companyId, folderItemId, page, withTrail } = parseOrThrow(pickerListSchema, input);
  const { access, root, rootPath, start } = await loadPickerRoot(ctx, await pickerCompanyId(ctx, { envelopeId, companyId }));
  const folder = !folderItemId || folderItemId === start.id ? start : await refuseOnSharePointFailure(() => getDriveItem(access, folderItemId));
  if (!folder?.folder || !isInsideRoot(folder, root, rootPath)) throw new ConflictError("That folder is not available here.");
  const { items, truncated } = await refuseOnSharePointFailure(() => listChildItems(access, folder.id));
  const entries = items
    .filter((item) => item.folder || isPdfItem(item))
    .map((item): PickerEntry => ({ id: item.id, name: item.name, kind: item.folder ? "folder" : "pdf", size: item.size ?? null }))
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "folder" ? -1 : 1));
  const shown = slicePage(entries, page, PICKER_PAGE_SIZE);
  const trail = withTrail ? await refuseOnSharePointFailure(() => loadFolderTrail(access, folder)) : [];
  const top = trail.findIndex((crumb) => crumb.id === root.id);
  return {
    folder: { id: folder.id, name: folder.name },
    trail: trail.map((crumb, index) => ({ ...crumb, plain: top === -1 ? index < trail.length - 1 : index < top })),
    entries: shown.rows,
    total: shown.total,
    page: shown.page,
    pageSize: shown.pageSize,
    truncated,
  };
}
