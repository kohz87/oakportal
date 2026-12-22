import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { conversionDetailsSchema, type ConversionDetails } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// Where a converted template came from and its report, kept with its first version; null for a template that was not converted.
export async function getConversion(ctx: Ctx, templateId: string): Promise<(ConversionDetails & { madeAt: Date }) | null> {
  await requirePermission(ctx, "templates", "read");
  const row = await getScopedDb(ctx).documentTemplateVersion.findFirst({
    where: { templateId, reason: "converted", template: { deletedAt: null } },
    orderBy: { version: "asc" },
    select: { details: true, createdAt: true },
  });
  const details = conversionDetailsSchema.safeParse(row?.details);
  return row && details.success ? { ...details.data, madeAt: row.createdAt } : null;
}
