import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { isPdfItem } from "@/lib/sharepoint/is-pdf-item";
import { listChildItems } from "@/lib/sharepoint/list-child-items";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { refuseOnSharePointFailure } from "../refuse-on-sharepoint-failure";
import { pickerFolderSchema } from "../schemas";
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
  folder: { id: string; name: string; isRoot: boolean };
  entries: PickerEntry[];
  /** True when the folder holds more than was read. */
  truncated: boolean;
}

// The folders and PDFs directly in one folder the person may browse (the root, or a folder under it). Anything else is refused.
export async function listPickerFolder(ctx: Ctx, input: unknown): Promise<PickerListing> {
  const { envelopeId, companyId, folderItemId } = parseOrThrow(pickerFolderSchema, input);
  const { access, root, rootPath } = await loadPickerRoot(ctx, await pickerCompanyId(ctx, { envelopeId, companyId }));
  const folder = !folderItemId || folderItemId === root.id ? root : await refuseOnSharePointFailure(() => getDriveItem(access, folderItemId));
  if (!folder?.folder || !isInsideRoot(folder, root, rootPath)) throw new ConflictError("That folder is not available here.");
  const { items, truncated } = await refuseOnSharePointFailure(() => listChildItems(access, folder.id));
  const entries = items
    .filter((item) => item.folder || isPdfItem(item))
    .map((item): PickerEntry => ({ id: item.id, name: item.name, kind: item.folder ? "folder" : "pdf", size: item.size ?? null }))
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "folder" ? -1 : 1));
  return { folder: { id: folder.id, name: folder.name, isRoot: folder.id === root.id }, entries, truncated };
}
