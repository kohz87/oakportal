import { expect } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { makeDraftOnce } from "@/server/generation/make-draft-once";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { readSetupSigners } from "@/server/generation/signing/read-setup-signers";
import { startSigningBatch } from "@/server/generation/signing/start-signing-batch";

type Ref = { id: string };

// Sends a batch as the page does it, for the person ctx() names: make reads each document and makes the drafts from what the page shows (between: what happens while the batch is started), input is what Send gives for one company.
export function signingBatchDriver(ctx: () => Ctx, workspaceId: () => string) {
  const make = async (templates: Ref[], companies: Ref[], sendKey: string, masterValues: Record<string, string> = {}, between: () => Promise<unknown> = async () => undefined) => {
    const ids = templates.map(({ id }) => id);
    const plans = [];
    const shown = new Map<string, string>();
    for (const company of companies) {
      const { documents } = await openSetupDocuments(ctx(), { templateIds: ids, templateVersions: {}, companyId: company.id, open: ids, sections: { batch: {}, companies: {} }, masterValues });
      for (const one of documents) if (!one.word) shown.set(company.id + one.templateId, JSON.stringify(one.live));
      plans.push(await readSetupSigners(ctx(), { companyId: company.id, documents: documents.map((one) => ({ id: one.templateId, name: "ZZ " + one.templateId, title: one.title, version: one.version, shown: shown.get(company.id + one.templateId) ?? null, word: one.seal })) }));
    }
    const started = await startSigningBatch(ctx(), { templateIds: ids, companyIds: companies.map(({ id }) => id), masterValues, fillDefaults: true }, sendKey);
    await between();
    const drafts = [];
    for (const item of started.items) {
      const made = await makeDraftOnce(ctx(), { batchId: started.batchId, itemId: item.itemId, shown: shown.get(item.companyId + item.templateId) });
      expect(made.status).toBe("GENERATED");
      drafts.push({ companyId: item.companyId, id: item.documentId, templateId: item.templateId, title: item.title });
    }
    return { batchId: started.batchId, items: started.items, plans, drafts };
  };
  type Made = Awaited<ReturnType<typeof make>>;
  const input = (made: Made, at: number, companies: Ref[], more: object = {}) => ({
    batchId: made.batchId,
    companyId: companies[at]!.id,
    signers: made.plans[at]!.signers.map(({ key, email }) => ({ key, email })),
    message: "ZZ please sign.",
    inTurn: false,
    remindEvery: null,
    send: true,
    seal: { signers: made.plans[at]!.seal.signers, documents: Object.fromEntries(made.drafts.filter(({ companyId }) => companyId === companies[at]!.id).map(({ id, templateId }) => [id, made.plans[at]!.seal.documents[templateId]!])) },
    onlyToRead: [] as string[],
    ...more,
  });
  const envelopes = () => db.esigningEnvelope.findMany({ where: { workspaceId: workspaceId() }, include: { recipients: { orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }] }, documents: { orderBy: { sortOrder: "asc" } }, fieldDefinitions: true }, orderBy: { createdAt: "asc" } });
  return { make, input, envelopes };
}
