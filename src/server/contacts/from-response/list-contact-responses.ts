import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import { requirePermission } from "@/lib/permissions/require-permission";
import { loadResponseLinks } from "@/server/forms/responses/load-response-links";

const MOST = 20;

export interface ContactResponseRow {
  id: string;
  name: string;
  email: string | null;
  formTitle: string;
  submittedAt: string;
  isLinked: boolean;
  /** Only for somebody who may see contacts. */
  contactId: string | null;
}

// The newest form responses, at most 20, to fill in a new contact from; with a text only those whose sender, email or form has it. Needs forms:read and contacts:create.
export async function listContactResponses(ctx: Ctx, query: string): Promise<ContactResponseRow[]> {
  await requirePermission(ctx, "forms", "read");
  await requirePermission(ctx, "contacts", "create");
  const db = getScopedDb(ctx);
  const text = query.trim().slice(0, 100);
  const contains = { contains: escapeLike(text), mode: "insensitive" as const };
  const rows = await db.formSubmission.findMany({
    where: { deletedAt: null, ...(text ? { OR: [{ respondentName: contains }, { respondentEmail: contains }, { form: { title: contains } }] } : {}) },
    select: { id: true, formId: true, respondentName: true, respondentEmail: true, submittedAt: true, companyId: true, contactId: true, metadata: true },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    take: MOST,
  });
  const [forms, links, canRead] = await Promise.all([
    db.form.findMany({ where: { id: { in: [...new Set(rows.map((row) => row.formId))] } }, select: { id: true, title: true } }),
    loadResponseLinks(ctx, rows),
    hasPermission(ctx, "contacts", "read"),
  ]);
  return rows.map((row) => {
    const contactId = links.get(row.id)?.contactId ?? null;
    return {
      id: row.id,
      name: row.respondentName ? maskIdText(row.respondentName) : "No name given",
      email: row.respondentEmail,
      formTitle: forms.find((form) => form.id === row.formId)?.title ?? "",
      submittedAt: row.submittedAt.toISOString(),
      isLinked: contactId !== null,
      contactId: canRead ? contactId : null,
    };
  });
}
