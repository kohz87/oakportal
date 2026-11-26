import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";

// The first free slug for a form in the workspace: base, then base-2, base-3 and so on.
export async function ensureUniqueFormSlug(ctx: Ctx, base: string): Promise<string> {
  const scoped = getScopedDb(ctx);
  for (let attempt = 1; attempt <= 50; attempt++) {
    const candidate = attempt === 1 ? base : base + "-" + attempt;
    const taken = await scoped.form.findFirst({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
  throw new ValidationError("Choose a different name for this form.", { title: ["Too many forms have this name."] });
}
