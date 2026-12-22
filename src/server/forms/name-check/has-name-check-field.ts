import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// True when the form has a company name question with this key. The check route answers for no other question.
export async function hasNameCheckField(ctx: Ctx, formId: string, fieldKey: string): Promise<boolean> {
  const row = await getScopedDb(ctx).formField.findFirst({
    where: { formId, key: fieldKey, type: "COMPANY_NAME_CHECK" },
    select: { id: true },
  });
  return row !== null;
}
