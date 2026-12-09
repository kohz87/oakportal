import { httpsUrlOrNull } from "@/lib/sharepoint/https-url-or-null";
import { formatDateTime } from "@/lib/time/format";
import type { SharePointFolderView } from "./sharepoint-folder-view";

// The stored folder row as the page shows it.
export function toFolderView(row: { folderName: string; folderWebUrl: string; lastVerifiedAt: Date | null } | null | undefined): SharePointFolderView | null {
  if (!row) return null;
  return { name: row.folderName, url: httpsUrlOrNull(row.folderWebUrl), checked: row.lastVerifiedAt ? formatDateTime(row.lastVerifiedAt) : null };
}
