import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertCompanyLive } from "../assert-company-live";
import { isContactUnused } from "./is-contact-unused";
import { joinedSchema, PERSON_JOINED, PERSON_PARTED, UNDO_DAYS } from "./joined-schema";
import { lockCompanyPeople } from "./lock-company-people";

const undoSchema = z.object({ companyId: z.string().min(1).max(100), joinId: z.uuid() });

// Takes back "Yes, one person", for as long as the list offers it (UNDO_DAYS): the posts and holdings that had no contact before have none again, unless they were given another since. The contact that was made for them goes too, unless something else uses it by now. Draft envelopes stay as they are; their page says that the person is two now (listPartedSigners).
export async function undoSamePerson(ctx: Ctx, input: unknown): Promise<{ name: string }> {
  const { companyId, joinId } = parseOrThrow(undoSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    await assertCompanyLive(tx, companyId);
    await lockCompanyPeople(tx, ctx.workspaceId, companyId);
    const entry = await tx.auditLog.findFirst({ where: { resource: "companies", resourceId: companyId, action: PERSON_JOINED, after: { path: ["joinId"], equals: joinId } }, select: { after: true, at: true } });
    const joined = joinedSchema.safeParse(entry?.after).data;
    if (!joined) throw new ConflictError("This can't be undone any more.");
    if (entry!.at.getTime() < Date.now() - UNDO_DAYS * 86_400_000) throw new ConflictError("This was said more than " + UNDO_DAYS + " days ago, so it can't be undone here any more.");
    const { name, contactId, isContactMade, officerIds, shareholderIds } = joined;
    const parted = [
      await tx.companyOfficer.updateMany({ where: { id: { in: officerIds }, companyId, contactId }, data: { contactId: null } }),
      await tx.companyShareholder.updateMany({ where: { id: { in: shareholderIds }, companyId, contactId }, data: { contactId: null } }),
    ];
    if (parted[0]!.count + parted[1]!.count === 0) throw new ConflictError("The entries of " + name + " were changed since, so there is nothing to undo.");
    await writeAudit(tx, ctx, { action: PERSON_PARTED, resource: "companies", resourceId: companyId, summary: "Took back that the two entries of " + name + " are one person", before: { ...joined, joinedAt: entry!.at.toISOString() } });
    if (isContactMade && (await isContactUnused(tx, contactId))) {
      await tx.contact.delete({ where: { id: contactId } });
      await writeAudit(tx, ctx, { action: "CONTACT_DELETED", resource: "contacts", resourceId: contactId, summary: "Deleted contact " + name + ", which was made for the two entries" });
    }
    return { name };
  });
}