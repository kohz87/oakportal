import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The company and contact a link would point at must be live records of this workspace. A null or missing id is not checked.
export async function loadLinkTargets(ctx: Ctx, input: { companyId?: string | null; contactId?: string | null }): Promise<void> {
  const scoped = getScopedDb(ctx);
  if (input.companyId && !(await scoped.company.findFirst({ where: { id: input.companyId, deletedAt: null }, select: { id: true } }))) {
    throw new NotFoundError("That company was not found.");
  }
  if (input.contactId && !(await scoped.contact.findFirst({ where: { id: input.contactId, deletedAt: null }, select: { id: true } }))) {
    throw new NotFoundError("That contact was not found.");
  }
}
