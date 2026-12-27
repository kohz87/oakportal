import { endSentence } from "@/lib/labels/end-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The reason a new company with this UEN and name cannot be created, or null when it can. A UEN in the recycle bin counts too:
// the unique index covers deleted rows, so the create would fail anyway. Names are compared without case, live companies only.
export async function findCompanyClash(ctx: Ctx, input: { uen: string; name: string }): Promise<string | null> {
  const scoped = getScopedDb(ctx);
  const sameUen = await scoped.company.findFirst({ where: { uen: input.uen }, select: { name: true, deletedAt: true } });
  if (sameUen?.deletedAt) return "A company with this UEN is in the recycle bin. A person can restore it.";
  if (sameUen) return endSentence("A company with this UEN already exists: " + sameUen.name);
  const name = input.name.trim();
  const sameName = await scoped.company.findFirst({
    where: { deletedAt: null, name: { equals: name, mode: "insensitive" } },
    select: { id: true },
  });
  return sameName ? "A live company named " + name + " already exists." : null;
}
