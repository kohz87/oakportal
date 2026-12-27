import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { strayLinksProblem } from "@/lib/templates/gone/stray-links-problem";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { insertPartial } from "./insert-partial";
import { assertMayBeSigned } from "./library/assert-may-be-signed";
import { prepareTemplateWrite } from "./prepare-template-write";
import { requirePersonWriter } from "./require-person-writer";
import { partialInputSchema } from "./schemas";
import { uniquePartialNameError } from "./unique-partial-name";

// Creates a section of the library. Its reference name ({{> name}}) is unique in the workspace. before: see prepareTemplateWrite.
export async function createPartial(ctx: Ctx, input: unknown, before?: unknown) {
  const data = parseOrThrow(partialInputSchema, input);
  const userId = requirePersonWriter(ctx);
  await requirePermission(ctx, "partials", "create");
  const stray = strayLinksProblem(data.contentJson ?? EMPTY_TEMPLATE_DOC);
  if (stray) throw new ValidationError(stray);
  const prepared = prepareTemplateWrite(data.contentJson ?? EMPTY_TEMPLATE_DOC, undefined, before);
  try {
    const row = await getScopedDb(ctx).$transaction(async (tx) => {
      await assertMayBeSigned(tx, { id: null, category: data.category, doc: data.contentJson ?? EMPTY_TEMPLATE_DOC });
      return insertPartial(tx, ctx, userId, data, prepared);
    });
    return { kind: "done", value: row } satisfies WriteResult<typeof row>;
  } catch (err) {
    return uniquePartialNameError(err);
  }
}
