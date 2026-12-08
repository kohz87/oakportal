import type { DriveAccess } from "./drive-access";
import type { DriveItem } from "./drive-item-types";
import { findChildItem } from "./find-child-item";
import { MAX_NAME_ATTEMPTS } from "./sharepoint-constants";
import { SharePointNeedsPerson } from "./sharepoint-needs-person";
import { suffixedFileName } from "./suffixed-file-name";
import { uploadFileInSession } from "./upload-file-in-session";

export interface UploadNewFileInput {
  parentId: string;
  fileName: string;
  bytes: Uint8Array;
  /** The name chosen by an earlier try of the same filing: it is tried first, and only a file with this filing's own content may be taken as its earlier upload. */
  earlierName?: string | null;
  /** Called before a name is used, so it can be saved. False means the name is taken by another filing: the next one is tried. */
  reserveName?: (name: string) => Promise<boolean>;
  /**
   * Whether an item already under the name is this filing's own earlier upload (a lost answer, a 504 after the write). afterOwnUpload is true when the
   * item was found because this very call's upload was answered 409; false when the name was already in use before anything was sent.
   */
  /** Awaited before every fragment is sent: a worker renews its lease here, and may throw to stop. */
  onProgress?: () => Promise<void>;
  isOwnEarlierUpload?: (item: DriveItem, name: string, afterOwnUpload: boolean) => boolean;
}

export interface UploadedNewFile {
  item: DriveItem;
  name: string;
}

// Puts a file in a folder under a name nobody has used. A name already in use is looked at first: an item with this filing's own content is taken as done
// (a retry after a lost answer never files the copy twice), anything else makes the next suffixed name be tried. The upload itself refuses to replace
// (conflictBehavior=fail), so a name that is taken meanwhile is a clash too, never an overwrite.
export async function uploadNewFile(access: DriveAccess, input: UploadNewFileInput): Promise<UploadedNewFile> {
  const names: string[] = input.earlierName ? [input.earlierName] : [];
  for (let attempt = 1; attempt <= MAX_NAME_ATTEMPTS; attempt++) {
    const name = suffixedFileName(input.fileName, attempt);
    if (!names.includes(name)) names.push(name);
  }
  for (const name of names) {
    if (input.reserveName && !(await input.reserveName(name))) continue;
    const existing = await findChildItem(access, input.parentId, name);
    if (existing) {
      if (input.isOwnEarlierUpload?.(existing, name, false)) return { item: existing, name };
      continue;
    }
    const item = await uploadFileInSession(access, input.parentId, name, input.bytes, input.onProgress);
    if (item) return { item, name };
    const raced = await findChildItem(access, input.parentId, name);
    if (raced && input.isOwnEarlierUpload?.(raced, name, true)) return { item: raced, name };
  }
  throw new SharePointNeedsPerson("No free file name was found for " + input.fileName + ".");
}
