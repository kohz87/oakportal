import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertLinkedPrint } from "./assert-linked-print";
import { insertTemplate } from "./insert-template";
import { prepareTemplateSave } from "./prepare-template-save";
import { requirePersonWriter } from "./require-person-writer";
import { templateInputSchema } from "./schemas";

// Creates a Word template in the caller's workspace. Without content the template starts empty.
export async function createTemplate(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(templateInputSchema, input);
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "create");
  const prepared = await prepareTemplateSave(ctx, data.contentJson ?? EMPTY_TEMPLATE_DOC);
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    if (data.contentJson) await assertLinkedPrint(ctx, data.contentJson, tx);
    return insertTemplate(tx, ctx, userId, data, prepared);
  });
  return { kind: "done", value: row } satisfies WriteResult<typeof row>;
}
