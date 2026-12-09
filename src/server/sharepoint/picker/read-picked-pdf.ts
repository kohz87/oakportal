import { ConflictError } from "@/lib/errors";
import { downloadDriveItem } from "@/lib/sharepoint/download-drive-item";
import { getDriveItem } from "@/lib/sharepoint/get-drive-item";
import { isPdfItem } from "@/lib/sharepoint/is-pdf-item";
import { MAX_UPLOAD_BYTES } from "@/lib/uploads/max-upload-bytes";
import { refuseOnSharePointFailure } from "../refuse-on-sharepoint-failure";
import { isInsideRoot } from "./is-inside-root";
import type { PickerRoot } from "./picker-root";

export interface PickedPdf {
  name: string;
  bytes: Uint8Array;
  driveId: string;
  itemId: string;
}

// Reads one file the person picked: it must sit under the root, be a PDF by name, and be no larger than an upload may be (checked from SharePoint's
// own size before anything is downloaded). The bytes are checked as a PDF again when the document is added to the envelope.
export async function readPickedPdf(picker: PickerRoot, itemId: string): Promise<PickedPdf> {
  const item = await refuseOnSharePointFailure(() => getDriveItem(picker.access, itemId));
  if (!item || !isInsideRoot(item, picker.root, picker.rootPath) || !isPdfItem(item)) throw new ConflictError("That file is not available here.");
  if ((item.size ?? 0) > MAX_UPLOAD_BYTES) throw new ConflictError(item.name + " is larger than 25 MB.");
  const bytes = await refuseOnSharePointFailure(() => downloadDriveItem(picker.access, item.id, MAX_UPLOAD_BYTES));
  return { name: item.name, bytes, driveId: picker.access.driveId, itemId: item.id };
}
