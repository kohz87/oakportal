// Starts a new draft envelope with the ticked finalised documents of one company, in the order given (the list's). Nothing is sent: the draft opens in the wizard.
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { z } from "zod";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { defaultEnvelopeTitle } from "@/app/(staff)/documents/esigning/new/_lib/default-title";
import { ensureDraft } from "@/app/(staff)/documents/esigning/new/actions/ensure-draft";
import { discardFreshDraft } from "@/app/(staff)/documents/esigning/new/actions/discard-fresh-draft";
import { checkSigningSelection } from "./check-signing-selection";
import { loadLiveDocument } from "./load-live-document";

const idsSchema = z.object({
  documentIds: z
    .array(z.string().trim().min(1).max(64))
    .min(1, "Choose at least one document.")
    .max(200, "Choose at most 200 documents at once."),
});

export async function startEnvelopeFromGenerated(ctx: Ctx, documentIds: readonly string[]): Promise<{ envelopeId: string }> {
  const { documentIds: rawIds } = parseOrThrow(idsSchema, { documentIds });
  await requirePermission(ctx, "esigning", "create");
  await requirePermission(ctx, "esigning", "update");
  await requirePermission(ctx, "generation", "read");
  const ids = [...new Set(rawIds)];
  const docs = [];
  for (const id of ids) docs.push(await loadLiveDocument(ctx, id));
  const companyIds = [...new Set(docs.map((doc) => doc.companyId).filter((value): value is string => value !== null))];
  const companies = companyIds.length
    ? await getScopedDb(ctx).company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } })
    : [];
  const nameById = new Map(companies.map((company) => [company.id, company.name]));
  const rows = docs.map((doc) => ({
    title: doc.title,
    status: doc.status,
    companyId: doc.companyId,
    companyName: doc.companyId ? (nameById.get(doc.companyId) ?? "") : "",
  }));
  const problem = checkSigningSelection(rows);
  if (problem) throw new ConflictError(problem);
  const companyId = docs[0].companyId;
  const envelopeId = await ensureDraft(ctx, { envelopeId: null, companyId, title: defaultEnvelopeTitle(docs.map((doc) => doc.title)) });
  try {
    for (const doc of docs) {
      await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: doc.id } });
    }
  } catch (err) {
    await discardFreshDraft(ctx, envelopeId, true);
    throw err;
  }
  return { envelopeId };
}
