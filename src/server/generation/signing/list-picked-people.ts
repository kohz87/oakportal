import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { loadItemPicks } from "../people/load-item-picks";
import { loadTemplatePersonFields } from "../person-answers/load-template-person-fields";
import { readItemAnswers } from "../sources/read-item-answers";

// The people picked for one document of a batch: for the lists it prints, whoever put them there, and for its questions. They sign a document that has no signature block to say who does. A company
// among them signs through somebody else, so it is left out, and so is anyone whose record is gone.
export async function listPickedPeople(ctx: Ctx, companyId: string, document: { templateId: string | null; configuration: unknown }): Promise<{ key: string; name: string }[]> {
  const { templateId, configuration } = document;
  if (templateId === null) return [];
  const db = getScopedDb(ctx);
  const [asks] = await loadTemplatePersonFields(ctx, [templateId]);
  const off = isRecord(configuration) && Array.isArray(configuration.sections) ? configuration.sections.flatMap((one) => (isRecord(one) && one.on === false ? [one.id] : [])) : [];
  // A list whose sections are all left out is not printed.
  const printed = (asks?.pickTags ?? []).filter((tag) => (asks?.sectionsOf[tag] ?? [null]).some((section) => !off.includes(section)));
  const people = (await loadItemPicks(ctx, companyId, configuration)).people ?? {};
  const answered = Object.values(readItemAnswers(configuration)).flatMap((answer) => ("person" in answer ? [answer.person] : []));
  const keys = [...new Set([...printed.flatMap((tag) => people[tag] ?? []), ...answered].map((pick) => personRecordKey(pickRecordKey(pick))))];
  const idsOf = (kind: string) => keys.flatMap((key) => (key.startsWith(kind + ":") ? [key.slice(kind.length + 1)] : []));
  const [officers, holders, contacts] = await Promise.all([
    db.companyOfficer.findMany({ where: { companyId, id: { in: idsOf("officer") } }, select: { id: true, name: true, identificationType: true, contactId: true } }),
    db.companyShareholder.findMany({ where: { companyId, id: { in: idsOf("shareholder") }, shareholderType: "INDIVIDUAL" }, select: { id: true, name: true } }),
    db.contact.findMany({ where: { id: { in: idsOf("contact") }, deletedAt: null, contactType: "INDIVIDUAL" }, select: { id: true, fullName: true } }),
  ]);
  const linked = officers.flatMap(({ contactId }) => contactId ?? []);
  const corporate = (await db.contact.findMany({ where: { id: { in: linked }, contactType: "CORPORATE" }, select: { id: true } })).map(({ id }) => id);
  const names = new Map([
    ...officers.flatMap(({ id, name, identificationType, contactId }) => (identificationType === "UEN" || corporate.includes(contactId ?? "") ? [] : [["officer:" + id, name] as const])),
    ...holders.map(({ id, name }) => ["shareholder:" + id, name] as const),
    ...contacts.map(({ id, fullName }) => ["contact:" + id, fullName] as const),
  ]);
  return keys.flatMap((key) => (names.has(key) ? [{ key, name: names.get(key)! }] : []));
}
