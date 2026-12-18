import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { comparableValue } from "@/server/contacts/comparable-value";
import { loadCompanyLabel } from "@/server/contacts/load-company-label";

const inputSchema = z.object({
  companyId: z.string().min(1).max(100).nullable(),
  signers: z.array(z.object({ id: z.string().min(1).max(100), contactId: z.string().min(1).max(100), email: z.string().trim().max(200) })).max(200),
});

// For each signer whose email their contact keeps only for a company other than the envelope's, that company's name, by signer id. A signer
// whose email is general or the envelope company's own is left out, as is one the contact does not hold.
export async function listSignerEmailCompanies(ctx: Ctx, input: unknown): Promise<Record<string, string>> {
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "contacts", "read");
  const { companyId, signers } = parseOrThrow(inputSchema, input);
  const details = await getScopedDb(ctx).contactDetail.findMany({
    where: { contactId: { in: signers.map((signer) => signer.contactId) }, detailType: "EMAIL", deletedAt: null },
    orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }, { createdAt: "asc" }],
    select: { contactId: true, value: true, companyId: true },
  });
  const tied = signers.flatMap((signer) => {
    const same = details.filter((detail) => detail.contactId === signer.contactId && comparableValue("EMAIL", detail.value) === comparableValue("EMAIL", signer.email));
    const other = same.every((detail) => detail.companyId !== null && detail.companyId !== companyId) ? same[0]?.companyId : null;
    return other ? [{ id: signer.id, companyId: other }] : [];
  });
  const labelOf = await loadCompanyLabel(ctx, tied.map((item) => item.companyId));
  return Object.fromEntries(tied.map((item) => [item.id, labelOf(item.companyId)]));
}
