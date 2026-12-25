import { expect } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import type { CompanySeal } from "@/lib/seal/document-seal";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { readSetupSeal } from "@/server/generation/signing/read-setup-seal";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";

type Ref = { id: string };

// Makes a batch and its envelopes as the page does it, for the person ctx() names: make reads each document and makes the drafts from what the page shows (between: what happens while the batch is started; picks: who the lists and pickers name, for each company), input is what "Create envelope in e-signing" gives for one company.
export function signingBatchDriver(ctx: () => Ctx, workspaceId: () => string) {
  const make = async (templates: Ref[], companies: Ref[], sendKey: string, masterValues: Record<string, string> = {}, between: () => Promise<unknown> = async () => undefined, picks: Record<string, string[]> = {}) => {
    const people = Object.fromEntries(companies.map(({ id }) => [id, picks]));
    const ids = templates.map(({ id }) => id);
    const seals: CompanySeal[] = [];
    const opened = [];
    const shown = new Map<string, string>();
    for (const company of companies) {
      const { documents } = await openSetupDocuments(ctx(), { templateIds: ids, templateVersions: {}, companyId: company.id, open: ids, sections: { batch: {}, companies: {} }, masterValues, people });
      opened.push(documents);
      for (const one of documents) if (!one.word) shown.set(company.id + one.templateId, JSON.stringify(one.live));
      seals.push(await readSetupSeal(ctx(), { companyId: company.id, documents: documents.map((one) => ({ id: one.templateId, title: one.title, version: one.version, shown: shown.get(company.id + one.templateId) ?? null, word: one.seal, ids: one.ids })) }));
    }
    const started = await startSigningBatch(ctx(), { templateIds: ids, companyIds: companies.map(({ id }) => id), masterValues, people, fillDefaults: true }, sendKey);
    await between();
    const drafts = [];
    for (const item of started.items) {
      const made = await makeDraftOnce(ctx(), { batchId: started.batchId, itemId: item.itemId, shown: shown.get(item.companyId + item.templateId) });
      expect(made.status).toBe("GENERATED");
      drafts.push({ companyId: item.companyId, id: item.documentId, templateId: item.templateId, title: item.title });
    }
    return { batchId: started.batchId, items: started.items, seals, opened, drafts };
  };
  type Made = Awaited<ReturnType<typeof make>>;
  const input = (made: Made, at: number, companies: Ref[], more: object = {}) => {
    const drafts = made.drafts.filter(({ companyId }) => companyId === companies[at]!.id);
    return {
      batchId: made.batchId,
      companyId: companies[at]!.id,
      documentIds: drafts.map(({ id }) => id),
      seal: { signers: made.seals[at]!.signers as CompanySeal["signers"] | null, documents: Object.fromEntries(drafts.map(({ id, templateId }) => [id, made.seals[at]!.documents[templateId]!])) },
      names: Object.fromEntries(drafts.map(({ id, title }) => [id, title])),
      ...more,
    };
  };
  const envelopes = () => db.esigningEnvelope.findMany({ where: { workspaceId: workspaceId() }, include: { recipients: { orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }] }, documents: { orderBy: { sortOrder: "asc" } }, fieldDefinitions: true }, orderBy: { createdAt: "asc" } });
  return { make, input, envelopes };
}
