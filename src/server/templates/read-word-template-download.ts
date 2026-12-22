import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { readWordTemplateFileState } from "./read-word-template-file-state";
import { getTemplateVersion } from "./versions/get-template-version";

// The Word file of a Word template, for the download on its Setup page; with a version, the file that version had, for its history page. Checked against its checksum, and every download is audited.
export async function readWordTemplateDownload(ctx: Ctx, templateId: string, version?: number): Promise<{ name: string; bytes: Uint8Array }> {
  await requirePermission(ctx, "templates", "read");
  const template = await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: templateId, deletedAt: null } });
  const contentJson = version === undefined ? template?.contentJson : (await getTemplateVersion(ctx, templateId, version)).contentJson;
  const metadata = readOakDocMetadata(contentJson);
  if (!template || !metadata) throw new NotFoundError("Word template not found.");
  const file = await readWordTemplateFileState(contentJson);
  if (file.state === "missing") throw new NotFoundError(WORD_TEMPLATE_REFUSAL);
  if (file.state === "mismatch") throw new NotFoundError(WORD_TEMPLATE_MISMATCH);
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_WORD_FILE_DOWNLOADED",
      resource: "templates",
      resourceId: template.id,
      summary: "Downloaded the Word file of " + template.name + (version === undefined ? "" : ", version " + version),
    });
  });
  return { name: metadata.fileName, bytes: file.bytes };
}
