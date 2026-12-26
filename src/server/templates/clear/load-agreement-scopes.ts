import { SCOPE_CHANGED } from "@/lib/audit/scope-changed";
import { SCOPE_RETURNED } from "@/lib/audit/scope-returned";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { pinnedSectionIds } from "@/lib/templates/clear/pinned-section-ids";
import { readWordPin } from "@/lib/templates/word-section/read-word-pin";
import { takenScopesIn } from "@/server/agreements/taken-scopes-in";

// The sections the service agreements need, by id, whatever their status: each scope of work, and the sections its copy names when that stands for a Word file (the file's own and those inside it).
// Also those of a copy that "Use this wording" replaced, for as long as the agreement may go back to it: only the audit names them then. A clearing leaves them and the purge keeps them.
export async function loadAgreementScopes(db: Pick<ScopedTx, "serviceAgreement" | "serviceAgreementItem" | "auditLog">): Promise<Set<string>> {
  const [scopes, copies, entries] = await Promise.all([
    db.serviceAgreementItem.findMany({ distinct: ["sowPartialId"], select: { sowPartialId: true } }),
    db.serviceAgreementItem.findMany({ where: { partialContentSnapshot: { contains: "data-oakdoc-sow" } }, select: { partialContentSnapshot: true } }),
    db.auditLog.findMany({ where: { resource: "billing", action: { in: [SCOPE_CHANGED, SCOPE_RETURNED] } }, orderBy: { at: "asc" }, select: { action: true, at: true, resourceId: true, before: true, after: true } }),
  ]);
  const changed = [...new Set(entries.flatMap((one) => one.resourceId ?? []))];
  const [agreements, items] = changed.length === 0 ? [[], []] : await Promise.all([
    db.serviceAgreement.findMany({ where: { id: { in: changed } }, select: { id: true, status: true } }),
    db.serviceAgreementItem.findMany({ where: { agreementId: { in: changed } }, select: { id: true, agreementId: true, sowPartialId: true, partialVersion: true } }),
  ]);
  const replaced = agreements.flatMap(({ id, status }) => [...takenScopesIn(status, entries.filter((one) => one.resourceId === id), items.filter((one) => one.agreementId === id)).values()].map(({ agreed }) => agreed));
  const named = [...copies, ...replaced].flatMap(({ partialContentSnapshot }) => pinnedSectionIds({ oakDocPartials: [readWordPin(partialContentSnapshot)] }));
  return new Set([...scopes.map((one) => one.sowPartialId), ...replaced.map((one) => one.sowPartialId), ...named]);
}
