import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { generatedListWhere } from "./generated-list-where";
import { listGeneratedDocumentsSchema } from "./schemas";

// How many generated documents listGeneratedDocuments would list for the same filters, over all pages.
export async function countListedGeneratedDocuments(ctx: Ctx, input: unknown): Promise<number> {
  const filters = parseOrThrow(listGeneratedDocumentsSchema, input);
  await requirePermission(ctx, "generation", "read");
  return getScopedDb(ctx).generatedDocument.count({ where: await generatedListWhere(ctx, filters) });
}
