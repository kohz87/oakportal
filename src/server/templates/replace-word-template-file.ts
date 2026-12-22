import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { describeUnsupportedOakDocTags } from "@/lib/templates/oak-doc/describe-unsupported-oak-doc-tags";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { WORD_TEMPLATE_OFF } from "@/lib/templates/word-template-notes";
import { DOCX_MIME_TYPE } from "@/server/generation/read-generated-docx";
import { discardReplacedDocx } from "@/server/generation/discard-replaced-docx";
import { lockTemplate } from "./lock-template";
import { requirePersonWriter } from "./require-person-writer";
import { requireVersionUnchanged } from "./require-version-unchanged";
import { writeTemplateVersion } from "./versions/write-template-version";

const MAX_WORD_FILE_BYTES = 25 * 1024 * 1024;

// Replaces the Word file of an Oakcloud Word template that is on with an uploaded one; one that is off takes no new file. The file must be a real Word document (a zip with
// word/document.xml). Its checksum and size are worked out here, never taken from the browser, and its field tags are read from the
// file itself. The new file is kept as a stored file of its own (so backups include it); the old file stays in storage,
// because the version before this one names it: no clean-up may delete a Word file without looking in DocumentTemplateVersion. Audited.
// Returns what the file contains that Oakportal cannot fill, so the screen can warn.
export async function replaceWordTemplateFile(
  ctx: Ctx,
  input: { templateId: string; fileName: string; bytes: Uint8Array; seenVersion?: number },
): Promise<{ version: number; fieldCount: number; unsupported: string[] }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > MAX_WORD_FILE_BYTES) {
    throw new ValidationError("The Word file must be between 1 byte and 25 MB.", { file: ["Choose a smaller Word file."] });
  }
  if (!/\.docx$/i.test(input.fileName)) {
    throw new ValidationError("Choose a Word document (.docx).", { file: ["Only .docx files can replace a Word template."] });
  }
  // One read of the file gives its field list and what it holds that Oakportal cannot fill yet; a zip bomb is refused here.
  const scan = await scanOakDocFile(input.bytes).catch((err: unknown) => {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError("That file is not a Word document. Choose a .docx file.", { file: ["This is not a readable .docx file."] });
  });
  const sha256 = createHash("sha256").update(input.bytes).digest("hex");
  // Kept as a stored file, so backups include it.
  const stored = await storeFile(ctx, { name: input.fileName, mimeType: DOCX_MIME_TYPE, bytes: input.bytes });
  const storageKey = stored.storageKey;
  let version: number;
  try {
    version = await getScopedDb(ctx).$transaction(async (tx) => {
      await lockTemplate(tx, ctx.workspaceId, input.templateId);
      const existing = await tx.documentTemplate.findFirst({ where: { id: input.templateId, deletedAt: null } });
      const before = readOakDocMetadata(existing?.contentJson);
      if (!existing || !before) throw new NotFoundError("Word template not found.");
      requireVersionUnchanged(input.seenVersion, existing.version, "template");
      if (!existing.isActive) throw new ValidationError(WORD_TEMPLATE_OFF);
      const record = (existing.contentJson as { oakDoc: Record<string, unknown> }).oakDoc;
      const updated = await tx.documentTemplate.update({
        where: { id: existing.id },
        data: {
          contentJson: {
            ...(existing.contentJson as Record<string, unknown>),
            oakDoc: { ...record, storageKey, sha256, fileName: input.fileName, fileSize: input.bytes.byteLength, mimeType: DOCX_MIME_TYPE, fieldTags: scan.fieldTags, unsupportedTags: scan.unsupportedTags },
          } as Prisma.InputJsonValue,
          version: { increment: 1 },
        },
      });
      await writeTemplateVersion(tx, ctx, { before: existing, after: updated, reason: "word_file" });
      await writeAudit(tx, ctx, {
        action: "TEMPLATE_WORD_FILE_REPLACED",
        resource: "templates",
        resourceId: existing.id,
        summary: "Replaced the Word file of " + existing.name,
        before: { fileName: before.fileName, sha256: before.sha256, fileSize: before.fileSize },
        after: { fileName: input.fileName, sha256, fileSize: input.bytes.byteLength },
      });
      return updated.version;
    });
  } catch (err) {
    await discardReplacedDocx(ctx, stored.id);
    throw err;
  }
  return { version, fieldCount: scan.fieldTags.length, unsupported: describeUnsupportedOakDocTags(scan.unsupportedTags) };
}
