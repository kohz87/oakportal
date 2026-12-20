// Empties a made-up form so it can be built again: its uploads and their stored files, its responses and its questions. The
// form row stays, so its public link and id stay the same.
import type { PrismaClient } from "../../../src/generated/prisma/client";
import { getStorageProvider } from "../../../src/lib/storage/get-storage-provider";

export async function clearUxForm(db: PrismaClient, formId: string): Promise<void> {
  const uploads = await db.formUpload.findMany({ where: { formId }, select: { fileId: true, file: { select: { storageKey: true } } } });
  await db.formUpload.deleteMany({ where: { formId } });
  const storage = getStorageProvider();
  for (const upload of uploads) {
    await storage.remove(upload.file.storageKey).catch(() => undefined);
  }
  await db.storedFile.deleteMany({ where: { id: { in: uploads.map((upload) => upload.fileId) } } });
  await db.formSubmission.deleteMany({ where: { formId } });
  await db.formField.deleteMany({ where: { formId } });
  await db.form.update({ where: { id: formId }, data: { submissionsCount: 0 } });
}
