// Says whether a made-up form is whole: published, with every question of the definition, at least the seeded responses and
// uploads, and every upload row with its file still in storage. Extra questions, responses or uploads (other people's test
// data) never make a form incomplete; only something missing does.
import type { PrismaClient } from "../../../src/generated/prisma/client";
import { getStorageProvider } from "../../../src/lib/storage/get-storage-provider";
import type { UxForm } from "./ux/ux-form-types";

export async function isUxFormComplete(db: PrismaClient, formId: string, def: UxForm): Promise<boolean> {
  const form = await db.form.findUnique({ where: { id: formId }, select: { status: true } });
  if (!form || form.status !== "PUBLISHED") return false;
  const fields = await db.formField.findMany({ where: { formId }, orderBy: { position: "asc" }, select: { key: true } });
  const have = new Set(fields.map((field) => field.key));
  if (!def.fields.every((field) => have.has(field.key ?? ""))) return false;
  if ((await db.formSubmission.count({ where: { formId } })) < def.responses.length) return false;
  const uploads = await db.formUpload.findMany({ where: { formId }, select: { file: { select: { storageKey: true } } } });
  if (uploads.length < def.responses.filter((row) => row.upload).length) return false;
  const storage = getStorageProvider();
  for (const upload of uploads) {
    if (!(await storage.exists(upload.file.storageKey))) return false;
  }
  return true;
}
