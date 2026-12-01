import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { isEngagementLetterTemplate } from "./is-engagement-letter-template";

// The template of a new agreement must exist and be an engagement-letter template, whatever the form sent, so a resolution cannot become an agreement letter.
export async function assertEngagementLetterTemplate(ctx: Ctx, templateId: string): Promise<void> {
  const template = await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: templateId, deletedAt: null }, select: { name: true, category: true } });
  if (!template) throw new ValidationError("The template was not found.", { templateId: ["Choose an engagement letter template."] });
  if (!isEngagementLetterTemplate(template)) {
    throw new ValidationError("This template is not an engagement letter.", { templateId: ["Choose an engagement letter or master services agreement template."] });
  }
}
