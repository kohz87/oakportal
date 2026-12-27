// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { loadAgreementEnvelope } from "@/server/agreements/load-agreement-envelope";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listAgreementDocuments } from "@/server/generation/agreement/list-agreement-documents";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: make } = await import("./helpers/make-pdf-bytes");
  return { htmlToPdf: async () => make(["ZZ Letter"]) };
});
// The guard is in the memory of one server process: without it two presses are as two processes.
vi.mock("@/server/esigning/with-send-guard", () => ({ withSendGuard: (_key: string, run: () => Promise<unknown>) => run() }));

let t: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeScopeFixture("letter-choice");
  await t.scope({ content: "<p>ZZ Agreed words.</p>" });
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

// As everybody who signed in, with their name.
const send = (agreementId: string, letterId?: string, ctx: Ctx = { ...t.ctx, actorName: "ZZ UX TEST Sender" }) => sendAgreementForSigning(ctx, { agreementId, letterId });
const make = async (agreementId: string, templateId = t.template.id) => {
  const { batchId, items } = await startGenerationBatch(t.ctx, { templateIds: [templateId], companyIds: [t.company.id], fillDefaults: true, own: { [t.company.id]: { [templateId]: { agreementId } } } });
  expect(await generateBatchItem(t.ctx, { batchId, itemId: items[0]!.itemId })).toMatchObject({ status: "GENERATED" });
  return items[0]!.documentId;
};
const envelopes = () => db.esigningEnvelope.count({ where: { workspaceId: t.workspaceId } });
const statusOf = async (id: string) => (await db.generatedDocument.findUniqueOrThrow({ where: { id } })).status;
const signingOf = async (id: string) => (await db.serviceAgreement.findUniqueOrThrow({ where: { id } })).signingEnvelopeId;
const lettersIn = async (envelopeId: string) => (await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } })).map(({ generatedDocumentId }) => generatedDocumentId);

describe("which letter of an agreement goes for signing (integration)", () => {
  // Counterexample found (review, M7).
  it("a document from another template is only offered, whatever its name says", async () => {
    const { id } = await db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name: "ZZ Letter of disengagement", category: "LETTER", content: "<p>ZZ</p>", contentJson: t.template.contentJson as object, placeholders: [], createdById: t.userId } });
    const one = await t.drafted();
    const other = await make(one.agreementId, id);
    expect(await listAgreementDocuments(t.ctx, one.agreementId)).toMatchObject([{ id: other, isLetter: false }]);
    const before = await envelopes();
    await expect(send(one.agreementId)).rejects.toThrow("Choose what is to be signed");
    expect([await envelopes(), await statusOf(other), await statusOf(one.letterId)]).toEqual([before, "DRAFT", "DRAFT"]);
    expect(await lettersIn((await send(one.agreementId, other)).envelopeId)).toEqual([other]);
    expect(await signingOf(one.agreementId)).toBeNull();
    // Or the agreement's own letter is made.
    const { envelopeId } = await send(one.agreementId, one.letterId);
    expect([await lettersIn(envelopeId), await signingOf(one.agreementId)]).toEqual([[one.letterId], envelopeId]);
  });

  // Counterexample found (review, M8).
  it("one that says something else than the agreement now is refused, taken by itself, by hand or in a draft envelope, and the own letter goes instead", async () => {
    const [free, enclosed] = [await t.drafted(), await t.drafted()];
    const [letter, inside] = [await make(free.agreementId), await make(enclosed.agreementId)];
    await send(enclosed.agreementId);
    for (const { item } of [free, enclosed]) await db.serviceAgreementItem.update({ where: { id: item.id }, data: { partialContentSnapshot: "<p>ZZ Other words.</p>" } });
    const before = await envelopes();
    for (const [agreementId, letterId] of [[free.agreementId, undefined], [free.agreementId, letter], [enclosed.agreementId, undefined], [enclosed.agreementId, inside]] as const) {
      await expect(send(agreementId, letterId)).rejects.toThrow(/has other wording for the scope of work of .* than its agreement\. Press Render letter/);
    }
    expect([await envelopes(), await statusOf(letter)]).toEqual([before, "DRAFT"]);
    await generateEngagementLetter(t.ctx, { agreementId: free.agreementId });
    const { envelopeId } = await send(free.agreementId, free.letterId);
    expect(await lettersIn(envelopeId)).toEqual([free.letterId]);
    expect((await free.letter()).content).toContain("ZZ Other words.");
  });

  // Counterexample found (review, S14): each press left an empty draft, and the agreement knew an empty one.
  it.each(["made in Generate documents", "of its own"])("eight presses at once on a final letter %s make one envelope and no empty one", async (kind) => {
    const one = await t.drafted();
    const isOwn = kind === "of its own";
    const letterId = isOwn ? one.letterId : await make(one.agreementId);
    if (isOwn) await generateEngagementLetter(t.ctx, { agreementId: one.agreementId });
    await finaliseGeneratedDocument(t.ctx, { documentId: letterId });
    const before = await envelopes();
    const made = await Promise.all(Array.from({ length: 8 }, () => send(one.agreementId)));
    const ids = [...new Set(made.map(({ envelopeId }) => envelopeId))];
    expect([ids.length, await envelopes(), await lettersIn(ids[0]!)]).toEqual([1, before + 1, [letterId]]);
    expect(await signingOf(one.agreementId)).toBe(isOwn ? ids[0] : null);
    expect(await db.esigningEnvelopeRecipient.count({ where: { envelopeId: ids[0]!, type: "SIGNER" } })).toBe(1);
  });

  it("an empty draft of an earlier press traps nothing: a proper one is made, or the one with the letter is known again", async () => {
    const one = await t.drafted();
    const empty = async () => {
      const { envelopeId } = await createEnvelopeDraft(t.ctx, { title: "ZZ Empty", companyId: t.company.id });
      await db.serviceAgreement.update({ where: { id: one.agreementId }, data: { signingEnvelopeId: envelopeId } });
    };
    await empty();
    const { envelopeId } = await send(one.agreementId);
    expect([await lettersIn(envelopeId), await signingOf(one.agreementId)]).toEqual([[one.letterId], envelopeId]);
    expect((await loadAgreementEnvelope(t.ctx, one.letterId))!.isLost).toBe(false);
    await empty();
    expect(await loadAgreementEnvelope(t.ctx, one.letterId)).toMatchObject({ id: envelopeId, isLost: true });
    expect(await send(one.agreementId)).toEqual({ envelopeId });
    expect(await signingOf(one.agreementId)).toBe(envelopeId);
    expect((await loadAgreementEnvelope(t.ctx, one.letterId))!.isLost).toBe(false);
  });

  it("somebody without one of the rights changes nothing", async () => {
    const all = "billing:READ billing:UPDATE catalog:READ companies:READ generation:READ generation:UPDATE vault:CREATE esigning:READ esigning:CREATE esigning:UPDATE".split(" ").map((one) => one.split(":") as [string, PermissionAction]);
    const user = await makeUser();
    const [own, viaBatch] = [await t.drafted(), await t.drafted()];
    const letter = await make(viaBatch.agreementId);
    const before = await envelopes();
    for (const [resource, action] of all.filter(([one]) => one !== "catalog")) {
      const role = await makeRole(t.workspaceId, all.filter(([a, b]) => a !== resource || b !== action));
      await db.membership.deleteMany({ where: { userId: user.id } });
      await makeMembership(user.id, t.workspaceId, role.id);
      const ctx = { ...personCtx(user.id, t.workspaceId, role.id), actorName: user.name };
      for (const { agreementId } of [own, viaBatch]) await expect(send(agreementId, undefined, ctx), resource + " " + action).rejects.toThrow("permission");
      expect([await envelopes(), await statusOf(letter), await statusOf(own.letterId), (await own.letter()).content], resource + " " + action).toEqual([before, "DRAFT", "DRAFT", ""]);
    }
  }, 60_000);
});
