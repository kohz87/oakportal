import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { insertPartial } from "./insert-partial";
import { prepareTemplateWrite } from "./prepare-template-write";
import { requirePersonWriter } from "./require-person-writer";
import { partialInputSchema } from "./schemas";
import { uniquePartialNameError } from "./unique-partial-name";

// Creates a reusable partial. Its reference name ({{> name}}) is unique in the workspace.
export async function createPartial(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(partialInputSchema, input);
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "create");
  const prepared = prepareTemplateWrite(data.contentJson ?? EMPTY_TEMPLATE_DOC);
  try {
    const row = await getScopedDb(ctx).$transaction((tx) => insertPartial(tx, ctx, userId, data, prepared));
    return { kind: "done", value: row } satisfies WriteResult<typeof row>;
  } catch (err) {
    return uniquePartialNameError(err);
  }
}
