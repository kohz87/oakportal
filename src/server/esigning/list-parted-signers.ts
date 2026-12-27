import { groupSamePerson } from "@/lib/contacts/group-same-person";
import { isSameName } from "@/lib/contacts/is-same-name";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { joinedSchema, PERSON_PARTED } from "@/server/companies/same-person/joined-schema";
import { listDraftsOfJoin } from "@/server/companies/same-person/list-drafts-of-join";
import { loadPersonEntries } from "@/server/companies/same-person/load-person-entries";
import { SIGNERS_CONFIRMED } from "./confirm-signers";

// The signers of a draft envelope who were one person when it was made and are two now (undoSamePerson), by name, until somebody saves the signers again or says that they are right. It only tells: the envelope can be sent as it is.
export async function listPartedSigners(ctx: Ctx, envelopeId: string, companyId: string): Promise<string[]> {
  const db = getScopedDb(ctx);
  const looked = await db.auditLog.findFirst({ where: { resource: "esigning", resourceId: envelopeId, action: { in: ["ESIGNING_RECIPIENTS_SET", SIGNERS_CONFIRMED] } }, orderBy: { at: "desc" }, select: { at: true } });
  const parted = await db.auditLog.findMany({ where: { resource: "companies", resourceId: companyId, action: PERSON_PARTED, ...(looked ? { at: { gt: looked.at } } : {}) }, select: { before: true } });
  const names = new Set<string>();
  for (const { before } of parted) {
    const joined = joinedSchema.safeParse(before).data;
    if (joined?.joinedAt && (await listDraftsOfJoin(db, companyId, joined, new Date(joined.joinedAt))).some(({ id }) => id === envelopeId)) names.add(joined.name);
  }
  if (names.size === 0) return [];
  const people = groupSamePerson(await loadPersonEntries(db, companyId));
  return [...names].filter((name) => people.filter((entries) => entries.some((entry) => isSameName(entry.name, name))).length > 1);
}
