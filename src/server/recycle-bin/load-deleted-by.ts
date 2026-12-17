import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { DeletedItem } from "./deleted-item";
import type { DeletedKind } from "./deleted-kinds";

// The audit entries that mean "deleted". Companies, generated documents, templates and partials have an Oakportal entry and an
// imported one (what the Oakcloud import copies); contacts and forms have only the imported one.
const DELETE_AUDIT_MATCHES: readonly { kind: DeletedKind; resource: string; action: string }[] = [
  { kind: "company", resource: "companies", action: "COMPANY_DELETED" },
  { kind: "company", resource: "Company", action: "DELETE" },
  { kind: "contact", resource: "Contact", action: "DELETE" },
  { kind: "generated", resource: "generation", action: "GENERATED_DOCUMENT_DELETED" },
  { kind: "generated", resource: "GeneratedDocument", action: "DELETE" },
  { kind: "template", resource: "templates", action: "TEMPLATE_ARCHIVED" },
  { kind: "template", resource: "DocumentTemplate", action: "DOCUMENT_TEMPLATE_DELETED" },
  { kind: "partial", resource: "partials", action: "PARTIAL_ARCHIVED" },
  { kind: "partial", resource: "TemplatePartial", action: "DELETE" },
  { kind: "form", resource: "Form", action: "DELETE" },
];

const IMPORT_PLACEHOLDER = "Imported from Oakcloud";

// Who deleted each record, by "kind:id", read from the newest audit entry that says so. Only the newest entry counts,
// even when it names nobody. No permission check here: the only caller, listDeletedItems, has checked read access per kind.
export async function loadDeletedBy(ctx: Ctx, items: readonly Pick<DeletedItem, "kind" | "id">[]): Promise<Map<string, string>> {
  const OR = DELETE_AUDIT_MATCHES.flatMap((match) => {
    const ids = items.filter((item) => item.kind === match.kind).map((item) => item.id);
    return ids.length > 0 ? [{ resource: match.resource, action: match.action, resourceId: { in: ids } }] : [];
  });
  if (OR.length === 0) return new Map();
  const rows = await getScopedDb(ctx).auditLog.findMany({
    where: { OR },
    orderBy: [{ at: "desc" }, { id: "desc" }],
    select: { resource: true, action: true, resourceId: true, actorId: true, actorName: true },
  });
  const newest = new Map<string, { actorId: string | null; actorName: string }>();
  for (const row of rows) {
    const kind = DELETE_AUDIT_MATCHES.find((match) => match.resource === row.resource && match.action === row.action)?.kind;
    if (!kind || row.resourceId === null) continue;
    const key = kind + ":" + row.resourceId;
    if (!newest.has(key)) newest.set(key, { actorId: row.actorId, actorName: row.actorName });
  }
  const names = await loadUserNames(ctx, [...newest.values()].flatMap((entry) => (entry.actorId ? [entry.actorId] : [])));
  const result = new Map<string, string>();
  for (const [key, entry] of newest) {
    const name = (entry.actorId ? names.get(entry.actorId) : undefined) ?? (entry.actorName === IMPORT_PLACEHOLDER ? undefined : entry.actorName);
    if (name) result.set(key, name);
  }
  return result;
}
