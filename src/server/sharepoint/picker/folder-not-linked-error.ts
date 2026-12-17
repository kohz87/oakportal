import { ConflictError } from "@/lib/errors";

// The company has no SharePoint folder linked yet, so the picker has nothing to browse. The picker shows this as a notice, not an error.
export class FolderNotLinkedError extends ConflictError {}
