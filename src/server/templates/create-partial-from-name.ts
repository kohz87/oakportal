import { ConflictError } from "@/lib/errors";
import type { Ctx } from "@/lib/ctx/types";
import { createPartial } from "./create-partial";
import { partialReferenceName } from "./partial-reference-name";

const MAX_ATTEMPTS = 50;

// Creates an empty partial from a typed name. The reference name is unique per workspace (archived partials keep theirs), so when
// it is taken the next free one is used: annual-return, annual-return-2, annual-return-3 and so on. Each try is its own
// transaction, so two people creating the same name at once cannot both win one reference.
export async function createPartialFromName(ctx: Ctx, displayName: string) {
  const base = partialReferenceName(displayName);
  for (let n = 1; n <= MAX_ATTEMPTS; n++) {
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
