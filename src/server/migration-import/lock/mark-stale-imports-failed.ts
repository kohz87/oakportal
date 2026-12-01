import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { clearStaleTemplateFilesNotes } from "../template-files/clear-stale-template-files-notes";

// Only called while this process holds the install lock, so no preview or import can still be running.
// A row left in PREVIEWING or IMPORTING by a crash is marked FAILED, so the page does not wait forever. A template files restore left running is marked interrupted.
export async function markStaleImportsFailed(): Promise<number> {
  const result = await db.oakcloudImport.updateMany({
    where: { status: { in: ["PREVIEWING", "IMPORTING"] } },
    data: { status: "FAILED", errorCode: "interrupted", finishedAt: new Date(), progressJson: Prisma.DbNull },
  });
  await clearStaleTemplateFilesNotes();
  return result.count;
}
