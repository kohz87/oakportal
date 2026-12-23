import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";

// The Word templates, in the bin or not, whose place an Oakportal version took and that nobody went back to. The nightly clean-up leaves them:
// they are the only way back. The audit trail is read beside the version that took the place, because that one can be deleted for good itself. No permission check: the
// callers have checked theirs.
export async function findReplacedWordTemplates(ctx: Ctx): Promise<Set<string>> {
  const db = getScopedDb(ctx);
  const [versions, audit] = await Promise.all([
    db.documentTemplateVersion.findMany({ where: { reason: "switched_on" }, select: { details: true } }),
    db.auditLog.findMany({ where: { resource: "templates", action: "TEMPLATE_SWITCHED" }, select: { before: true, after: true } }),
  ]);
  const named = [
    ...versions.map(({ details }) => (isRecord(details) ? details.wordTemplateId : null)),
    ...audit.flatMap(({ before, after }) => [isRecord(before) ? before.on : null, isRecord(after) ? after.wordTemplateId : null]),
  ].filter((id): id is string => typeof id === "string");
  // Going back turns the Word template on again.
  const off = await db.documentTemplate.findMany({ where: { id: { in: [...new Set(named)] }, isActive: false }, select: { id: true } });
  return new Set(off.map((one) => one.id));
}
