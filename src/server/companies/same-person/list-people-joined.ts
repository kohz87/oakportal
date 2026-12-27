import type { ScopedTx } from "@/lib/db/scoped-types";
import { listDraftsOfJoin, type JoinDraft } from "./list-drafts-of-join";
import { joinedSchema, PERSON_JOINED, PERSON_PARTED, UNDO_DAYS } from "./joined-schema";

/** drafts: the draft envelopes made since with that person as a signer; without titles for somebody who may not read envelopes. */
export type JoinedPerson = { joinId: string; name: string; drafts: JoinDraft[] };

// Who was said to be one person at a company in the last days and still is, the newest first: what can be undone.
export async function listPeopleJoined(db: Pick<ScopedTx, "auditLog" | "companyOfficer" | "companyShareholder" | "esigningEnvelope">, companyId: string, mayReadEnvelopes: boolean): Promise<JoinedPerson[]> {
  const entries = await db.auditLog.findMany({
    where: { resource: "companies", resourceId: companyId, action: { in: [PERSON_JOINED, PERSON_PARTED] }, at: { gte: new Date(Date.now() - UNDO_DAYS * 86_400_000) } },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    select: { action: true, before: true, after: true, at: true },
  });
  const one = ({ action, before, after, at }: (typeof entries)[number]) => {
    const joined = joinedSchema.safeParse(action === PERSON_JOINED ? after : before).data;
    return joined && { ...joined, at };
  };
  const read = (action: string) => entries.flatMap((entry) => (entry.action === action ? (one(entry) ?? []) : []));
  const undone = read(PERSON_PARTED).map(({ joinId }) => joinId);
  const open = read(PERSON_JOINED).filter(({ joinId }) => !undone.includes(joinId));
  if (open.length === 0) return [];
  const contactId = { in: open.map((one) => one.contactId) };
  const officers = await db.companyOfficer.findMany({ where: { companyId, contactId }, select: { id: true, contactId: true } });
  const holders = await db.companyShareholder.findMany({ where: { companyId, contactId }, select: { id: true, contactId: true } });
  const stands = (rows: { id: string; contactId: string | null }[], ids: string[], id: string) => rows.some((row) => ids.includes(row.id) && row.contactId === id);
  const standing = open.filter((one) => stands(officers, one.officerIds, one.contactId) || stands(holders, one.shareholderIds, one.contactId));
  return Promise.all(
    standing.map(async (joined) => {
      const drafts = await listDraftsOfJoin(db, companyId, joined, joined.at);
      return { joinId: joined.joinId, name: joined.name, drafts: mayReadEnvelopes ? drafts : drafts.map(() => ({ id: "", title: "" })) };
    }),
  );
}