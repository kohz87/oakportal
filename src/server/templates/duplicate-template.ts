import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { renewSectionIds } from "@/lib/templates/sections/renew-section-ids";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { discardReplacedDocx } from "@/server/generation/discard-replaced-docx";
import { DOCX_MIME_TYPE } from "@/server/generation/read-generated-docx";
import { copyTemplateName } from "./copy-template-name";
import { getTemplate } from "./get-template";
import { prepareTemplateSave } from "./prepare-template-save";
import { readWordTemplateFileState } from "./read-word-template-file-state";
import { requirePersonWriter } from "./require-person-writer";
import { writeTemplateVersion } from "./versions/write-template-version";

// Makes an independent copy of a template as last saved: "Copy of <name>", version 1, everything else the same. Its sections get new
// ids; standard clauses stay linked by name. A Word template's file is copied to a stored file of its own, so replacing one never
// touches the other; without a usable file the copy is refused. Presets and automations keep pointing at the original.
export async function duplicateTemplate(ctx: Ctx, templateId: unknown): Promise<{ id: string; name: string }> {
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "create");
  const source = await getTemplate(ctx, parseOrThrow(z.string().min(1).max(64), templateId));
  let { content, contentJson, placeholders } = source;
  let copiedFileId: string | null = null;
  if (isOakDocTemplate(contentJson)) {
    const file = await readWordTemplateFileState(contentJson);
    if (file.state !== "ready") throw new ValidationError(file.state === "missing" ? WORD_TEMPLATE_REFUSAL : WORD_TEMPLATE_MISMATCH);
    const stored = await storeFile(ctx, { name: readOakDocMetadata(contentJson)!.fileName, mimeType: DOCX_MIME_TYPE, bytes: file.bytes });
    copiedFileId = stored.id;
    const json = contentJson as { oakDoc: object };
    contentJson = { ...json, oakDoc: { ...json.oakDoc, storageKey: stored.storageKey } };
  } else if (isTiptapNode(contentJson)) {
    const renewed = renewSectionIds(contentJson, newId);
    // What a save derives from the sections must name the new ids; a template without sections is copied exactly as stored.
    if (renewed.ids.size > 0) {
      const prepared = await prepareTemplateSave(ctx, renewed.doc);
      const derived = new Map((prepared.placeholders as unknown[]).filter(isRecord).map((entry) => [entry.key, entry]));
      content = prepared.content;
      contentJson = prepared.contentJson as typeof contentJson;
      if (Array.isArray(placeholders)) placeholders = placeholders.map((entry) => (isRecord(entry) ? { ...entry, ...derived.get(entry.key) } : entry)) as typeof placeholders;
    }
  }
  try {
    return await getScopedDb(ctx).$transaction(async (tx) => {
      const copy = await tx.documentTemplate.create({
        data: {
          workspaceId: ctx.workspaceId,
          name: copyTemplateName(source.name),
          description: source.description,
          category: source.category,
          compositionType: source.compositionType,
          pageSize: source.pageSize,
          content,
          contentJson: contentJson === null ? undefined : toInputJson(contentJson),
          placeholders: toInputJson(placeholders),
          sharePointRelativeFolderPath: source.sharePointRelativeFolderPath,
          resolutionPreset: source.resolutionPreset === null ? undefined : toInputJson(source.resolutionPreset),
          isActive: source.isActive,
          createdById: userId,
        },
      });
      await writeTemplateVersion(tx, ctx, { before: null, after: copy, reason: "duplicated", details: { sourceTemplateId: source.id, sourceVersion: source.version } });
      await writeAudit(tx, ctx, {
        action: "TEMPLATE_DUPLICATED",
        resource: "templates",
        resourceId: copy.id,
        summary: "Duplicated template " + source.name + " as " + copy.name,
        before: { sourceTemplateId: source.id, sourceVersion: source.version },
        after: { name: copy.name, category: source.category, pageSize: source.pageSize },
      });
      return { id: copy.id, name: copy.name };
    });
  } catch (err) {
    await discardReplacedDocx(ctx, copiedFileId);
    throw err;
  }
}
