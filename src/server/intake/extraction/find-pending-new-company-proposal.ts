import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The id of a pending new-company proposal for this UEN (from any source), or null. Keeps a second upload from a second item.
export async function findPendingNewCompanyProposal(ctx: Ctx, uen: string): Promise<string | null> {
  const found = await getScopedDb(ctx).proposal.findFirst({
    where: {
      status: "PENDING",
      resource: "companies",
      changes: { path: ["dedupeKey"], equals: "newCompany:" + uen },
    },
    select: { id: true },
  });
  return found?.id ?? null;
}
