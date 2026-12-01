import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { isStandInEnvelopeTitle } from "@/lib/labels/is-stand-in-envelope-title";
import { readableEnvelopeTitle } from "@/lib/labels/readable-envelope-title";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { envelopeStatusLabel } from "./envelope-status-label";
import { loadEnvelopeDocumentNames } from "./load-envelope-document-names";
import { companyEnvelopeChoicesSchema } from "./schemas";

// The newest envelopes of one company (up to 200, not removed), for a task stage that links an envelope: the ID to store and the words to show.
export async function listCompanyEnvelopeChoices(ctx: Ctx, input: unknown): Promise<{ id: string; title: string; status: string }[]> {
  const data = parseOrThrow(companyEnvelopeChoicesSchema, input);
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const [company, rows] = await Promise.all([
    scoped.company.findFirst({ where: { id: data.companyId, deletedAt: null }, select: { name: true } }),
    scoped.esigningEnvelope.findMany({
      where: { companyId: data.companyId, deletedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 200,
      select: { id: true, title: true, status: true, createdAt: true, expiresAt: true },
    }),
  ]);
  const names = await loadEnvelopeDocumentNames(scoped, rows.filter((row) => isStandInEnvelopeTitle(row.title)).map((row) => row.id));
  const now = new Date();
  return rows.map((row) => ({
    id: row.id,
    title: readableEnvelopeTitle({ title: row.title, documentNames: names.get(row.id) ?? [], companyName: company?.name ?? null, createdAt: row.createdAt }),
    status: envelopeStatusLabel(effectiveEnvelopeStatus(row, now)),
  }));
}
