// Stores the tiny PNG for one made-up response: the bytes go through storeFile, then a FormUpload row ties the file to the
// form, the field and the submission. Returns the stored file id, which the answer holds as [fileId].
import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { newId } from "../../../src/lib/ids/new-id";
import { storeFile } from "../../../src/lib/storage/store-file";
import { TINY_PNG_BYTES } from "./ux/tiny-png";

export interface StoreUxUploadInput {
  formId: string;
  submissionId: string;
  fieldKey: string;
  name: string;
}

export async function storeUxUpload(db: PrismaClient, ctx: Ctx, input: StoreUxUploadInput): Promise<string> {
  const stored = await storeFile(ctx, { name: input.name, mimeType: "image/png", bytes: TINY_PNG_BYTES });
  await db.formUpload.create({
    data: {
      id: newId(),
      workspaceId: ctx.workspaceId,
      formId: input.formId,
      submissionId: input.submissionId,
      fieldKey: input.fieldKey,
      fileId: stored.id,
    },
  });
  return stored.id;
}
