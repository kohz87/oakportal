import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// The KYC/CDD forms offered to one contact (their personal links that are still linked): the form title, whether a
// response has come in, and when. Needs forms:read as well as contacts:read.
export async function listContactFormLinks(ctx: Ctx, contactId: string) {
  await requirePermission(ctx, "contacts", "read");
  await requirePermission(ctx, "forms", "read");
  const db = getScopedDb(ctx);
  const links = await db.contactFormLink.findMany({
    where: { contactId, unlinkedAt: null },
    orderBy: { linkedAt: "desc" },
    select: { id: true, formId: true, submissionId: true, linkedAt: true },
  });
  const forms = await db.form.findMany({
    where: { id: { in: [...new Set(links.map((link) => link.formId))] } },
    select: { id: true, title: true },
  });
  const submissions = await db.formSubmission.findMany({
    where: { id: { in: links.flatMap((link) => (link.submissionId ? [link.submissionId] : [])) } },
    select: { id: true, submittedAt: true },
  });
  const titleOf = new Map(forms.map((form) => [form.id, form.title]));
  const submittedAt = new Map(submissions.map((submission) => [submission.id, submission.submittedAt]));
  return links.map((link) => ({
    id: link.id,
    title: titleOf.get(link.formId) ?? "Form",
    linkedAt: link.linkedAt,
    submittedAt: link.submissionId ? (submittedAt.get(link.submissionId) ?? null) : null,
  }));
}
