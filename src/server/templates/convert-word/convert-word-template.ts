import { createHash } from "node:crypto";
import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import { ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { compareConvertedWords } from "@/lib/templates/oak-doc/to-tiptap/compare-converted-words";
import type { ConversionDetails } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { convertOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { convertedPlaceholders } from "@/lib/templates/oak-doc/to-tiptap/converted-placeholders";
import { listSections } from "@/lib/templates/sections/list-sections";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { getTemplate } from "../get-template";
import { prepareTemplateWrite } from "../prepare-template-write";
import { readWordTemplateFileState } from "../read-word-template-file-state";
import { requirePersonWriter } from "../require-person-writer";
import { templateInputSchema } from "../schemas";
import { writeTemplateVersion } from "../versions/write-template-version";
import { convertedTemplateName } from "./converted-template-name";

// Makes an Oakportal version of a Word template: a new template beside it, turned off, whose first version keeps the report of what
// carried over and which Word file it came from. The Word template and its file are only read. The words both print are compared every
// time. A file that is missing, changed or not readable makes nothing.
export async function convertWordTemplate(ctx: Ctx, templateId: unknown): Promise<{ id: string; name: string }> {
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "create");
  const source = await getTemplate(ctx, parseOrThrow(z.string().min(1).max(64), templateId));
  if (!isOakDocTemplate(source.contentJson)) throw new ValidationError("Only a Word template can be made into an Oakportal version.");
  const file = await readWordTemplateFileState(source.contentJson);
  if (file.state !== "ready") throw new ValidationError(file.state === "missing" ? WORD_TEMPLATE_REFUSAL : WORD_TEMPLATE_MISMATCH);
  const converted = await convertOakDoc(file.bytes, newId);
  const input = parseOrThrow(templateInputSchema, {
    name: convertedTemplateName(source.name),
    description: source.description,
    category: source.category,
    pageSize: source.pageSize,
    contentJson: converted.doc,
  });
  const prepared = prepareTemplateWrite(converted.doc);
  const sections = listSections(converted.doc).length;
  const details: ConversionDetails = {
    sourceTemplateId: source.id,
    sourceName: source.name,
    sourceVersion: source.version,
    sourceSha256: createHash("sha256").update(file.bytes).digest("hex"),
    report: { fields: converted.fields, sections, notes: converted.notes, words: await compareConvertedWords(file.bytes, converted) },
  };
  return getScopedDb(ctx).$transaction(async (tx) => {
    const made = await tx.documentTemplate.create({
      data: {
        workspaceId: ctx.workspaceId,
        name: input.name,
        description: input.description,
        category: input.category,
        compositionType: source.compositionType,
        pageSize: input.pageSize,
        content: prepared.content,
        contentJson: prepared.contentJson,
        placeholders: toInputJson(convertedPlaceholders(prepared.placeholders, source.placeholders, converted.fields)),
        sharePointRelativeFolderPath: source.sharePointRelativeFolderPath,
        resolutionPreset: source.resolutionPreset === null ? undefined : toInputJson(source.resolutionPreset),
        isActive: false,
        createdById: userId,
      },
    });
    await writeTemplateVersion(tx, ctx, { before: null, after: made, reason: "converted", details: toInputJsonObject(details) });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_CONVERTED",
      resource: "templates",
      resourceId: made.id,
      summary: "Made an Oakportal version of template " + source.name,
      before: { sourceTemplateId: source.id, sourceVersion: source.version },
      after: {
        name: made.name,
        isActive: false,
        fields: converted.fields.length,
        sections,
        changed: converted.notes.filter((note) => note.part === "changed").length,
        missing: converted.notes.filter((note) => note.part === "missing").length,
        sameWords: details.report.words.same,
      },
    });
    return { id: made.id, name: made.name };
  });
}
