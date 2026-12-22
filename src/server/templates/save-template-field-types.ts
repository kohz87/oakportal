import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PERSON_GROUPS } from "@/lib/templates/company-answers/company-answer-types";
import { FIELD_TYPES } from "@/lib/templates/fields/field-spec";
import { mergeFieldSettings } from "@/lib/templates/fields/merge-field-settings";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePersonWriter } from "./require-person-writer";

const GROUPS: readonly string[] = PERSON_GROUPS;
const INPUT = z.object({
  templateId: z.string().min(1).max(64),
  fields: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(200),
        valueType: z.enum(FIELD_TYPES).nullable(),
        options: z.array(z.string().trim().min(1).max(200)).max(50),
      }),
    )
    .max(500),
});

// Saves the field types a template's fields are given on the Field types card. Works for Word and app-made templates; the content is
// never touched. A choice needs at least one option, a person's options name who may be picked, and a fee names one service at most. Needs templates:update, from a person only; writes one audit entry and bumps the version.
export async function saveTemplateFieldTypes(ctx: Ctx, input: unknown): Promise<{ version: number }> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const { templateId, fields } = parseOrThrow(INPUT, input);
  if (fields.some((field) => field.valueType === "choice" && field.options.length === 0)) {
    throw new ValidationError("A choice needs at least one option.");
  }
  if (fields.some((field) => field.valueType === "person" && field.options.some((option) => !GROUPS.includes(option)))) {
    throw new ValidationError("Choose who may be picked from the list.");
  }
  if (fields.some((field) => field.valueType === "fee" && field.options.length > 1)) {
    throw new ValidationError("A fee can name one service only.");
  }
  return getScopedDb(ctx).$transaction(async (tx) => {
    const template = await tx.documentTemplate.findFirst({
      where: { id: templateId, deletedAt: null },
      select: { id: true, name: true, version: true, placeholders: true },
    });
    if (!template) throw new NotFoundError("Template not found.");
    const version = template.version + 1;
    await tx.documentTemplate.update({
      where: { id: template.id },
      data: { placeholders: mergeFieldSettings(template.placeholders, fields) as Prisma.InputJsonValue, version },
    });
    await writeAudit(tx, ctx, {
      action: "TEMPLATE_FIELD_TYPES_UPDATED",
      resource: "templates",
      resourceId: templateId,
      summary: "Changed the field types of " + template.name,
      before: { version: template.version },
      after: { version, fields: fields.map((field) => ({ key: field.key, valueType: field.valueType })) },
    });
    return { version };
  });
}
