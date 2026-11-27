import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { createPartial } from "./create-partial";
import { partialReferenceName } from "./partial-reference-name";

const MAX_ATTEMPTS = 50;

// Creates an empty partial from a typed name. The reference name is unique per workspace (archived partials keep theirs), so when
// it is taken the next free one is used: annual-return, annual-return-2, annual-return-3 and so on. One query reads the taken
// names to find the first free suffix; the loop that follows is only a guard against two people creating the same name at once
// (each try is its own transaction, so the unique index lets only one win a reference).
export async function createPartialFromName(ctx: Ctx, displayName: string) {
  await requirePermission(ctx, "partials", "create");
  const base = partialReferenceName(displayName);
  const taken = new Set(
    (
      await getScopedDb(ctx).templatePartial.findMany({
        where: { name: { startsWith: escapeLike(base) } },
        select: { name: true },
      })
    ).map((row) => row.name),
  );
  let n = 1;
  while (taken.has(n === 1 ? base : base + "-" + n)) n++;
  for (const last = n + MAX_ATTEMPTS; n <= last; n++) {
    try {
      return await createPartial(ctx, {
        name: n === 1 ? base : base + "-" + n,
        category: "OTHER",
        displayName: displayName.slice(0, 200),
      });
    } catch (err) {
      if (!(err instanceof ConflictError)) throw err;
    }
  }
  throw new ConflictError("Too many partials share this name. Give the partial a different name.");
}
