import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { OakDocPersonAnswers } from "@/lib/templates/oak-doc/person-field-types";
import { personAnswersSchema } from "./person-answers-schema";

// The answers to the per-person questions kept with one batch item when the batch was started. None when there are none (or they are damaged).
export async function readItemPersonAnswers(ctx: Ctx, itemId: string): Promise<OakDocPersonAnswers> {
  const item = await getScopedDb(ctx).documentGenerationBatchItem.findFirst({ where: { id: itemId }, select: { configuration: true } });
  const configuration = item?.configuration;
  if (typeof configuration !== "object" || configuration === null || Array.isArray(configuration)) return {};
  const parsed = personAnswersSchema.safeParse((configuration as { personAnswers?: unknown }).personAnswers ?? {});
  return parsed.success ? parsed.data : {};
}
