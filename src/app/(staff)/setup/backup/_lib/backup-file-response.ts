import { Readable } from "node:stream";
import { contentDisposition } from "@/lib/http/content-disposition";
import type { BackupDownload } from "@/server/backups/backup-download";

// Sends a backup file as it is read from disk, never as a whole in memory. (Next.js drops a Content-Length header here.)
export function backupFileResponse(file: BackupDownload): Response {
  return new Response(Readable.toWeb(file.stream) as unknown as BodyInit, {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": contentDisposition("attachment", file.fileName),
      "Cache-Control": "no-store",
    },
  });
}
