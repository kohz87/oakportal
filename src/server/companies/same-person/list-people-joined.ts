import type { ScopedTx } from "@/lib/db/scoped-types";
import { joinedSchema, PERSON_JOINED, PERSON_PARTED } from "./joined-schema";

export type JoinedPerson = { joinId: string; name: string };

const DAYS = 30;

// Who was said to be one person at a company in the last days and still is, the newest first: what can be undone.
export async function listPeopleJoined(db: Pick<ScopedTx, "auditLog" | "companyOfficer" | "companyShareholder">, companyId: string): Promise<JoinedPerson[]> {
  const entries = await db.auditLog.findMany({
    where: { resource: "companies", resourceId: companyId, action: { in: [PERSON_JOINED, PERSON_PARTED] }, at: { gte: new Date(Date.now() - DAYS * 86_400_000) } },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    select: { action: true, before: true, after: true },
  });
  const read = (action: string) => entries.flatMap((entry) => (entry.action === action ? (joinedSchema.safeParse(action === PERSON_JOINED ? entry.after : entry.before).data ?? []) : []));
  const undone = read(PERSON_PARTED).map(({ joinId }) => joinId);
  const open = read(PERSON_JOINED).filter(({ joinId }) => !undone.includes(joinId));
  if (open.length === 0) return [];
  const contactId = { in: open.map((one) => one.contactId) };
  const officers = await db.companyOfficer.findMany({ where: { companyId, contactId }, select: { id: true, contactId: true } });
  const holders = await db.companyShareholder.findMany({ where: { companyId, contactId }, select: { id: true, contactId: true } });
  const stands = (rows: { id: string; contactId: string | null }[], ids: string[], id: string) => rows.some((row) => ids.includes(row.id) && row.contactId === id);
  return open.filter((one) => stands(officers, one.officerIds, one.contactId) || stands(holders, one.shareholderIds, one.contactId)).map(({ joinId, name }) => ({ joinId, name }));
}
