import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { PartialInput } from "./schemas";
import { createPartial } from "./create-partial";
import { freePartialName } from "./free-partial-name";
import { partialReferenceName } from "./partial-reference-name";

const MAX_ATTEMPTS = 50;

// Creates a section of the library from a typed name, empty unless more is given, with the next free reference name. The loop is only a guard against people creating the same
// name at once: each try is its own transaction, so the unique index lets one win a reference and the others look again. before: the text the wording was taken from (see prepareTemplateWrite).
export async function createPartialFromName(ctx: Ctx, displayName: string, more: Pick<PartialInput, "category"> & Partial<Pick<PartialInput, "contentJson" | "header" | "settings">> = { category: "OTHER" }, before?: unknown) {
  await requirePermission(ctx, "partials", "create");
  const base = partialReferenceName(displayName);
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      return await createPartial(ctx, { name: await freePartialName(getScopedDb(ctx), base), ...more, displayName: displayName.slice(0, 200) }, before);
    } catch (err) {
      if (!(err instanceof ConflictError)) throw err;
    }
  }
  throw new ConflictError("Too many sections share this name. Give the section a different name.");
}
