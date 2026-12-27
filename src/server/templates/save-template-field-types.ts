import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PERSON_GROUPS } from "@/lib/templates/company-answers/company-answer-types";
import { FIELD_TYPES } from "@/lib/templates/fields/field-spec";
import { ownKind } from "@/lib/templates/own-fields/own-kind";
import { mergeFieldSettings } from "@/lib/templates/fields/merge-field-settings";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { lockTemplate } from "./lock-template";
import { requirePersonWriter } from "./require-person-writer";
import { requireVersionUnchanged } from "./require-version-unchanged";
import { writeTemplateVersion } from "./versions/write-template-version";

const GROUPS: readonly unknown[] = PERSON_GROUPS;
const TEXT = z.string().trim().min(1).max(200);
const INPUT = z.object({
  templateId: z.string().min(1).max(64),
  // The version the page showed; the save is refused when someone else has saved since.
  seenVersion: z.int().min(1).optional(),
  fields: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(200),
        valueType: z.enum(FIELD_TYPES).nullable(),
        options: z.array(z.union([TEXT, z.object({ value: TEXT, label: TEXT })])).max(50),
      }),
    )
    .max(500),
  // The question that holds the document's financial year, or null for Automatic. Absent: left as it is.
  documentYearKey: z.string().trim().min(1).max(200).nullable().optional(),
});

// Saves the field types a template's fields are given on the Field types card. Works for Word and app-made templates; the content is
// never touched. A choice needs at least one option, a person's options name who may be picked, and a fee names one service at most. What a field made in the text is, the text says.
// Needs templates:update, from a person only; writes one audit entry and keeps the new version.
export async function saveTemplateFieldTypes(ctx: Ctx, input: unknown): Promise<{ version: number }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const { templateId, seenVersion, fields, documentYearKey } = parseOrThrow(INPUT, input);
  if (fields.some((field) => field.valueType === "choice" && field.options.length === 0)) {
    throw new ValidationError("A choice needs at least one option.");
  }
  if (fields.some((field) => field.valueType === "person" && field.options.some((option) => !GROUPS.includes(option)))) {
    throw new ValidationError("Choose who may be picked from the list.");
  }
  if (fields.some((field) => field.valueType === "fee" && field.options.length > 1)) {
    throw new ValidationError("A fee can name one service only.");
  }
  if (documentYearKey && !fields.some((field) => field.key === documentYearKey)) throw new ValidationError("Choose the financial year from this template's own questions.");
  const settings = documentYearKey === undefined ? fields : fields.map((field) => ({ ...field, documentYear: field.key === documentYearKey }));
  return getScopedDb(ctx).$transaction(async (tx) => {
    await lockTemplate(tx, ctx.workspaceId, templateId);
    const template = await tx.documentTemplate.findFirst({ where: { id: templateId, deletedAt: null } });
    if (!template) throw new NotFoundError("Template not found.");
    requireVersionUnchanged(seenVersion, template.version, "template");
    const updated = await tx.documentTemplate.update({
      where: { id: template.id },
      data: { placeholders: mergeFieldSettings(template.placeholders, settings.map((field) => ({ ...field, ...(ownKind(template.placeholders, field.key) ?? {}) }))) as Prisma.InputJsonValue, version: { increment: 1 } },
    });
    await writeTemplateVersion(tx, ctx, { before: template, after: updated, reason: "field_types" });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_FIELD_TYPES_UPDATED",
      resource: "templates",
      resourceId: templateId,
      summary: "Changed the field types of " + template.name,
      before: { version: template.version },
      after: { version: updated.version, fields: fields.map((field) => ({ key: field.key, valueType: field.valueType })), ...(documentYearKey === undefined ? {} : { documentYearKey }) },
    });
    return { version: updated.version };
  });
}
