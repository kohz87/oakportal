import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getCompany } from "@/server/companies/get-company";
import { contactSearchDetails } from "./contact-search-details";
import { screenedPeople } from "./screened-people";
import type { ScreeningTarget } from "./screening-run-schemas";
import type { ScreeningSubject } from "./subject-types";

const RECENT_MS = 10 * 60_000;

// Whom a check from this page can search: the company, its directors and its shareholders, or the one contact. Everything about a person comes from their contact, so somebody without one is listed but can't be checked.
export async function loadScreeningSubjects(ctx: Ctx, target: ScreeningTarget): Promise<ScreeningSubject[]> {
  await requirePermission(ctx, "contacts", "read");
  const db = getScopedDb(ctx);
  const view = "companyId" in target ? await getCompany(ctx, target) : null;
  const people = view ? screenedPeople(view).filter((one) => one.isCovered) : [{ key: "", name: "", posts: "", contactId: "contactId" in target ? target.contactId : null }];
  const ids = people.flatMap(({ contactId }) => contactId ?? []);
  const contacts = new Map((await db.contact.findMany({ where: { id: { in: ids }, deletedAt: null } })).map((one) => [one.id, one]));
  if (!view && contacts.size === 0) throw new NotFoundError("Contact not found.");
  const companyId = view?.company.id ?? null;
  // Names under way, also from another page, and names that were just searched.
  const checks = await db.screeningCheck.findMany({
    where: {
      AND: [
        { OR: [{ contactId: { in: ids } }, ...(companyId ? [{ companyId }] : [])] },
        { OR: [{ status: "NOT_RUN", run: { status: { in: ["QUEUED", "RUNNING"] } } }, { submittedAt: { gte: new Date(Date.now() - RECENT_MS) } }] },
      ],
    },
    select: { companyId: true, contactId: true, status: true },
  });
  const stateOf = (key: { companyId: string } | { contactId: string }) => {
    const mine = checks.filter((one) => ("companyId" in key ? one.companyId === key.companyId : one.contactId === key.contactId));
    const isUnderWay = mine.some(({ status }) => status === "NOT_RUN");
    return { blocked: isUnderWay ? "Is being checked now." : null, isRecent: mine.length > 0 && !isUnderWay };
  };
  const subjects: ScreeningSubject[] = [];
  if (view && companyId) {
    subjects.push({ key: "company", companyId, contactId: null, name: view.company.name, isEntity: true, country: null, dateOfBirth: null, gender: null, posts: "The company", ...stateOf({ companyId }) });
  }
  const seen = new Set<string>();
  for (const { key, name, posts, contactId } of people) {
    const contact = contacts.get(contactId ?? "");
    if (!contact) {
      subjects.push({ key, companyId: null, contactId: null, name, isEntity: false, country: null, dateOfBirth: null, gender: null, posts, blocked: "No contact linked, so they can’t be checked.", isRecent: false });
    } else if (!seen.has(contact.id)) {
      seen.add(contact.id);
      subjects.push({ key: contact.id, companyId: null, contactId: contact.id, ...contactSearchDetails(contact), posts, ...stateOf({ contactId: contact.id }) });
    }
  }
  return subjects;
}
