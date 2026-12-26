// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { activateAgreement } from "@/server/agreements/activate-agreement";
import { listReturnedScopes } from "@/server/agreements/list-returned-scopes";
import { listScopeProblems } from "@/server/agreements/list-scope-problems";
import { returnToAgreedScope } from "@/server/agreements/return-to-agreed-scope";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";
import { updatePartial } from "@/server/templates/update-partial";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";

vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: make } = await import("./helpers/make-pdf-bytes");
  return { htmlToPdf: async () => make(["ZZ Letter"]) };
});

const W = wordSample();
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeScopeFixture("effective-scope");
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

const printed = async (id: string) => {
  const { documents, problems } = await t.open(id);
  return documents[0] ? renderLiveHtml(documents[0].live) : problems.map((one) => one.message).join(" ");
};
// An agreement whose letter was sent and signed, or activated by hand, as the import left it: its copy is the notice that names a Word file, and the file is gone. Setup was written anew since.
async function lost(words: string, { isEffective = true, body = W.text(words) + W.text("ZZ In its own file") }: { isEffective?: boolean; body?: string } = {}) {
  const bytes = await W.file(body);
  const file = await t.word(bytes);
  const scope = await t.scope({ content: t.RECORD_STUB, contentJson: await t.word(await W.file(W.text(words))) });
  const one = await t.drafted();
  const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: one.agreementId });
  await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: isEffective ? "COMPLETED" : "VOIDED", completedAt: isEffective ? new Date() : null } });
  // One service of a kind for each company: those of the tests before are out of the way.
  if (isEffective) await db.clientService.updateMany({ where: { workspaceId: t.workspaceId }, data: { deletedAt: new Date() } });
  if (isEffective) await activateAgreement(t.ctx, { agreementId: one.agreementId });
  const pin = { partialId: scope.id, version: 1, sha256: file.oakDoc.sha256, storageKey: file.oakDoc.storageKey, nested: [] };
  const copy = t.pinnedStub(pin);
  await db.serviceAgreementItem.update({ where: { id: one.item.id }, data: { partialContentSnapshot: copy } });
  await updatePartial(t.ctx, scope.id, { name: scope.name, category: "AGREEMENT", contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ Today in Setup" }] }] } });
  const putBack = () => getStorageProvider().put(file.oakDoc.storageKey, bytes);
  await getStorageProvider().remove(file.oakDoc.storageKey);
  const { version } = await db.templatePartial.findUniqueOrThrow({ where: { id: scope.id } });
  const ref = { agreementId: one.agreementId, itemId: one.item.id };
  const itemNow = () => db.serviceAgreementItem.findUniqueOrThrow({ where: { id: one.item.id } });
  return { ...one, ref, copy, putBack, itemNow, envelopeId, take: () => takeCurrentScope(t.ctx, { ...ref, seenVersion: version }), version };
}
const audits = (agreementId: string, action: string) => db.auditLog.findMany({ where: { workspaceId: t.workspaceId, resourceId: agreementId, action }, orderBy: { at: "asc" } });

describe("an agreement in effect whose agreed scope of work is lost (integration)", () => {
  it("may take the wording of Setup, for new documents only: its signed letter stays as it was, and the audit keeps the notice", async () => {
    const one = await lost("ZZ Signed words");
    const letter = await one.letter();
    expect(letter.status).toBe("FINALIZED");
    expect(await printed(one.agreementId)).toContain("Setup has a later wording: open the agreement in Money › Agreements to see it and use it.");
    expect(await listScopeProblems(t.ctx, one.agreementId)).toMatchObject([{ itemId: one.item.id, mayTake: true, offer: { version: one.version } }]);
    await one.take();
    expect(await printed(one.agreementId)).toContain("ZZ Today in Setup");
    expect(await one.letter()).toEqual(letter);
    expect(await listScopeProblems(t.ctx, one.agreementId)).toEqual([]);
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toEqual([]);
    const [entry] = await audits(one.agreementId, "SERVICE_AGREEMENT_SCOPE_CHANGED");
    expect(entry).toMatchObject({ before: { itemId: one.item.id, partialVersion: 1, partialContentSnapshot: one.copy }, after: { partialVersion: one.version, agreementStatus: "EFFECTIVE", letterUnlocked: false } });
  });

  it("goes back to the agreed wording with one press once its file is here again", async () => {
    const one = await lost("ZZ Agreed once");
    const letter = await one.letter();
    const before = await one.itemNow();
    await one.take();
    await expect(returnToAgreedScope(t.ctx, one.ref)).rejects.toBeInstanceOf(ValidationError);
    await one.putBack();
    expect(await printed(one.agreementId)).toContain("ZZ Today in Setup");
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toMatchObject([{ itemId: one.item.id, service: one.item.variantNameSnapshot, takenVersion: one.version }]);
    await expect(returnToAgreedScope({ ...t.ctx, actor: "agent", channel: "mcp" }, one.ref)).rejects.toBeInstanceOf(PermissionError);
    await returnToAgreedScope(t.ctx, one.ref);
    expect(await printed(one.agreementId)).toContain("ZZ Agreed once");
    const { updatedAt: _then, ...was } = before as typeof before & { updatedAt?: Date };
    expect(await one.itemNow()).toMatchObject(was);
    expect(await one.letter()).toEqual(letter);
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toEqual([]);
    await expect(returnToAgreedScope(t.ctx, one.ref)).rejects.toBeInstanceOf(ValidationError);
    expect(await audits(one.agreementId, "SERVICE_AGREEMENT_SCOPE_RETURNED")).toMatchObject([{ before: { partialVersion: one.version }, after: { partialVersion: 1 } }]);
  });

  it("keeps its agreed wording while its file can be read, also when that file cannot be printed here", async () => {
    const one = await lost("ZZ Has a sign", { body: W.text("ZZ Has a sign") + W.control("oakdoc.signature.client", W.text("ZZ Sign")) });
    await one.putBack();
    expect(await listScopeProblems(t.ctx, one.agreementId)).toMatchObject([{ mayTake: false }]);
    expect(await printed(one.agreementId)).toContain("to see what to do");
    await expect(one.take()).rejects.toThrow("still kept");
    expect(await one.itemNow()).toMatchObject({ partialContentSnapshot: one.copy });
  });

  it("is never led away from wording taken as a draft and signed since, when the older file comes back", async () => {
    const one = await lost("ZZ Before signing", { isEffective: false });
    await one.take();
    expect((await one.letter()).status).toBe("DRAFT");
    await one.putBack();
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toHaveLength(1);
    const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: one.agreementId });
    expect((await one.letter()).content).toContain("ZZ Today in Setup");
    // Out for signing: nothing is offered and nothing changes.
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toEqual([]);
    await expect(returnToAgreedScope(t.ctx, one.ref)).rejects.toBeInstanceOf(ConflictError);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "COMPLETED", completedAt: new Date() } });
    await db.clientService.updateMany({ where: { workspaceId: t.workspaceId }, data: { deletedAt: new Date() } });
    await activateAgreement(t.ctx, { agreementId: one.agreementId });
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toEqual([]);
    await expect(returnToAgreedScope(t.ctx, one.ref)).rejects.toBeInstanceOf(ValidationError);
    expect(await printed(one.agreementId)).toContain("ZZ Today in Setup");
  });

  it("goes back on a draft too, whose final letter then opens again", async () => {
    const one = await lost("ZZ Draft agreed", { isEffective: false });
    await one.take();
    const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: one.agreementId });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
    await one.putBack();
    await returnToAgreedScope(t.ctx, one.ref);
    expect((await one.letter()).status).toBe("DRAFT");
    await sendAgreementForSigning(t.ctx, { agreementId: one.agreementId });
    expect((await one.letter()).content).toContain("ZZ Draft agreed");
  });

  it("takes one press of two at once, and nothing of another workspace", async () => {
    const one = await lost("ZZ Two at once");
    const results = await Promise.allSettled([one.take(), one.take()]);
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    await one.putBack();
    const back = await Promise.allSettled([returnToAgreedScope(t.ctx, one.ref), returnToAgreedScope(t.ctx, one.ref)]);
    expect(back.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    const other = await makeScopeFixture("effective-other");
    try {
      await expect(returnToAgreedScope(other.ctx, one.ref)).rejects.toBeInstanceOf(NotFoundError);
    } finally {
      await deleteTestWorkspace(db, other.workspaceId);
    }
  });
});
