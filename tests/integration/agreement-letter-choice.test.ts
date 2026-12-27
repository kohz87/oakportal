// @vitest-environment node
import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { loadAgreementEnvelope } from "@/server/agreements/load-agreement-envelope";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { checkGeneratedSources } from "@/server/esigning/check-generated-sources";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { listAgreementDocuments } from "@/server/generation/agreement/list-agreement-documents";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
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

// What happens in the middle of a press: before the letter is locked, and while the signers are written.
const during = vi.hoisted(() => ({ beforeLock: null as null | (() => Promise<unknown>), writingSigners: null as null | (() => void) }));
vi.mock("@/server/esigning/read-page-count", async (load) => {
  const { readPageCount } = await load<typeof import("@/server/esigning/read-page-count")>();
  return { readPageCount: async (bytes: Uint8Array) => (await during.beforeLock?.(), readPageCount(bytes)) };
});
vi.mock("@/server/esigning/anchors/keep-signer-keys", async (load) => {
  const actual = await load<typeof import("@/server/esigning/anchors/keep-signer-keys")>();
  return { ...actual, keepSignerKeys: async (...args: Parameters<typeof actual.keepSignerKeys>) => (during.writingSigners?.(), actual.keepSignerKeys(...args)) };
});

let t: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeScopeFixture("letter-choice");
  await t.scope({ content: "<p>ZZ Agreed words.</p>" });
});
afterEach(() => Object.assign(during, { beforeLock: null, writingSigners: null }));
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
const otherTemplate = () => db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name: "ZZ Letter of disengagement", category: "LETTER", content: "<p>ZZ</p>", contentJson: t.template.contentJson as object, placeholders: [], createdById: t.userId } });
// Turns an empty draft into an older, voided envelope with the letter in it.
const addVoided = async (envelopeId: string, generatedDocumentId: string) => {
  await db.esigningEnvelopeDocument.create({ data: { workspaceId: t.workspaceId, envelopeId, sourceKind: "GENERATED", visibility: "EVERYONE", generatedDocumentId, fileName: "ZZ.pdf", originalFileName: "ZZ.pdf", originalHash: "0".repeat(64), pageCount: 1, sortOrder: 0, fileSize: 1 } });
  await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED", createdAt: new Date("2026-01-01") } });
};
const envelopes = () => db.esigningEnvelope.count({ where: { workspaceId: t.workspaceId } });
const statusOf = async (id: string) => (await db.generatedDocument.findUniqueOrThrow({ where: { id } })).status;
const signingOf = async (id: string) => (await db.serviceAgreement.findUniqueOrThrow({ where: { id } })).signingEnvelopeId;
const lettersIn = async (envelopeId: string) => (await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } })).map(({ generatedDocumentId }) => generatedDocumentId);

describe("which letter of an agreement goes for signing (integration)", () => {
  // Counterexample found (review, M7).
  it("a document from another template is only offered, whatever its name says", async () => {
    const { id } = await otherTemplate();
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
      await expect(send(agreementId, letterId)).rejects.toThrow(/has other wording for the scope of work of .* than its agreement\. On the agreement's page in Money › Agreements, press Render letter/);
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
    expect((await loadAgreementEnvelope(t.ctx, one.letterId))!.repair).toBeNull();
    await empty();
    expect(await loadAgreementEnvelope(t.ctx, one.letterId)).toMatchObject({ id: envelopeId, repair: "link" });
    expect(await send(one.agreementId)).toEqual({ envelopeId });
    expect(await signingOf(one.agreementId)).toBe(envelopeId);
    expect((await loadAgreementEnvelope(t.ctx, one.letterId))!.repair).toBeNull();
  });

  // Counterexample found (review, S16).
  it.each([["DRAFT", "In a draft envelope"], ["SENT", "Out for signing"], ["COMPLETED", "Signed"]] as const)("another document of the agreement in an envelope that is %s is asked about, though the own letter is made", async (status, where) => {
    const one = await t.drafted();
    const other = await make(one.agreementId, (await otherTemplate()).id);
    const { envelopeId } = await send(one.agreementId, other);
    await generateEngagementLetter(t.ctx, { agreementId: one.agreementId });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status, completedAt: status === "COMPLETED" ? new Date() : null } });
    expect(await listAgreementDocuments(t.ctx, one.agreementId)).toMatchObject([{ id: other, isLetter: false, envelope: { id: envelopeId, where } }]);
    const before = await envelopes();
    await expect(send(one.agreementId)).rejects.toThrow("Choose what is to be signed");
    expect(await envelopes()).toBe(before);
    expect(await send(one.agreementId, other)).toEqual({ envelopeId });
    // Chosen for the agreement, it counts as signed for it; one that nobody chose does not.
    const signed = async () => (await listAgreementDocuments(t.ctx, one.agreementId))[0]!.signed;
    expect(await signed()).toEqual(status === "COMPLETED" ? { at: expect.any(String) } : null);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { metadata: {} } });
    expect(await signed()).toBeNull();
    expect(await lettersIn((await send(one.agreementId, one.letterId)).envelopeId)).toEqual([one.letterId]);
  });

  // Counterexample found (review, S17): stopped in between, the letter was in an envelope nobody signs, and the next press called it ready.
  it.each(["made in Generate documents", "of its own"])("the envelope of a letter %s has its signers or is not made, and one without them gets them", async (kind) => {
    const one = await t.drafted();
    const letterId = kind === "of its own" ? one.letterId : await make(one.agreementId);
    const before = await envelopes();
    during.writingSigners = () => {
      throw new Error("ZZ stopped");
    };
    await expect(send(one.agreementId)).rejects.toThrow("ZZ stopped");
    expect([await envelopes(), await signingOf(one.agreementId)]).toEqual([before, null]);
    during.writingSigners = null;
    const { envelopeId } = await send(one.agreementId);
    const signers = () => db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "SIGNER" }, select: { name: true, email: true, officerId: true } });
    const whole = await signers();
    expect(whole).toHaveLength(1);
    // As an earlier version left it.
    await db.esigningEnvelopeRecipient.deleteMany({ where: { envelopeId, type: "SIGNER" } });
    const unfinished = async () => (letterId === one.letterId ? (await loadAgreementEnvelope(t.ctx, letterId))!.repair === "signers" : (await listAgreementDocuments(t.ctx, one.agreementId))[0]!.envelope!.lacksSigners);
    expect(await unfinished()).toBe(true);
    expect(await send(one.agreementId)).toEqual({ envelopeId });
    expect([await signers(), await lettersIn(envelopeId), await unfinished()]).toEqual([whole, [letterId], false]);
  });

  // Counterexample found (review, S18).
  it.each(["made in Generate documents", "of its own"])("what changes about a letter %s between the checks and the lock is refused, and no envelope is made", async (kind) => {
    const isOwn = kind === "of its own";
    const changes: [RegExp, (one: Awaited<ReturnType<typeof t.drafted>>, letterId: string) => Promise<unknown>][] = [
      [/Finalise this document before sending it for signing/, (_one, documentId) => unlockGeneratedDocument(t.ctx, { documentId, reason: "ZZ wording" })],
      [/has other wording for the scope of work/, ({ item }) => db.serviceAgreementItem.update({ where: { id: item.id }, data: { partialContentSnapshot: "<p>ZZ Newer words.</p>" } })],
      [/This agreement is cancelled/, ({ agreementId }) => db.serviceAgreement.update({ where: { id: agreementId }, data: { status: "CANCELLED" } })],
    ];
    for (const [reason, change] of changes) {
      const one = await t.drafted();
      const letterId = isOwn ? one.letterId : await make(one.agreementId);
      const before = await envelopes();
      during.beforeLock = () => change(one, letterId);
      await expect(send(one.agreementId), String(reason)).rejects.toThrow(reason);
      during.beforeLock = null;
      expect([await envelopes(), await signingOf(one.agreementId)], String(reason)).toEqual([before, null]);
    }
  });

  // Counterexample found (review, gap after M8): e-signing did not know which agreement such a letter goes out for.
  it("an envelope prepared here with a letter from Generate documents is not sent once the agreement says something else; one the agreement has nothing to do with is", async () => {
    const [one, free] = [await t.drafted(), await t.drafted()];
    await make(one.agreementId);
    const { envelopeId } = await send(one.agreementId);
    const letter = await make(free.agreementId);
    await finaliseGeneratedDocument(t.ctx, { documentId: letter });
    const byHand = await createEnvelopeDraft(t.ctx, { title: "ZZ By hand", companyId: t.company.id });
    await addEnvelopeDocument(t.ctx, { envelopeId: byHand.envelopeId, source: { kind: "GENERATED", generatedDocumentId: letter }, visibility: "EVERYONE" });
    const problems = async (id: string) => (await checkGeneratedSources(t.ctx, id)).map(({ problem }) => problem);
    expect(await problems(envelopeId)).toEqual([null]);
    for (const { item } of [one, free]) await db.serviceAgreementItem.update({ where: { id: item.id }, data: { partialContentSnapshot: "<p>ZZ Other words.</p>" } });
    expect(await problems(envelopeId)).toEqual([expect.stringMatching(/has other wording for the scope of work of .* press Render letter, read that letter, and send it instead/)]);
    await expect(sendEnvelope(t.ctx, { envelopeId })).rejects.toThrow("has other wording for the scope of work");
    expect(await problems(byHand.envelopeId)).toEqual([null]);
    expect(await signingOf(one.agreementId)).toBeNull();
  });

  // The press linked it already; the page had no button.
  it("an own letter that is out while the agreement knows no envelope, or a voided one, can be linked from the page", async () => {
    const one = await t.drafted();
    const { envelopeId } = await send(one.agreementId);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "SENT" } });
    const old = await createEnvelopeDraft(t.ctx, { title: "ZZ Voided", companyId: t.company.id });
    await addVoided(old.envelopeId, one.letterId);
    for (const known of [null, old.envelopeId]) {
      await db.serviceAgreement.update({ where: { id: one.agreementId }, data: { signingEnvelopeId: known } });
      const shown = async () => { const view = (await loadAgreementEnvelope(t.ctx, one.letterId))!; return [view.id, view.repair]; };
      expect(await shown()).toEqual([envelopeId, "link"]);
      expect(await send(one.agreementId)).toEqual({ envelopeId });
      expect([await signingOf(one.agreementId), await shown()]).toEqual([envelopeId, [envelopeId, null]]);
    }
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
