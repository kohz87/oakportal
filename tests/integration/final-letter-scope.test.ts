// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { checkGeneratedSources } from "@/server/esigning/check-generated-sources";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { updatePartial } from "@/server/templates/update-partial";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { convertAllWordSections } from "@/server/templates/word-section/convert-all-word-sections";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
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
  t = await makeScopeFixture("final-letter");
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

type Drafted = Awaited<ReturnType<typeof t.drafted>>;
const send = (one: Drafted) => sendAgreementForSigning(t.ctx, { agreementId: one.agreementId });
const setEnvelope = (id: string, status: "VOIDED" | "SENT" | "DRAFT" | "COMPLETED") => db.esigningEnvelope.update({ where: { id }, data: { status } });
// Sent once and voided: the letter is final, and nobody signed it.
async function voided(one: Drafted) {
  const { envelopeId } = await send(one);
  await setEnvelope(envelopeId, "VOIDED");
  expect((await one.letter()).status).toBe("FINALIZED");
  return envelopeId;
}
const setCopy = (one: Drafted, partialContentSnapshot: string) => db.serviceAgreementItem.update({ where: { id: one.item.id }, data: { partialContentSnapshot } });
// The scope as the import left it, an agreement on it that main made (its copy is the notice), and its letter, final after a voided envelope.
async function onWord(words: string) {
  const scope = await t.scope({ content: t.RECORD_STUB, contentJson: await t.word(await W.file(W.text(words))) });
  const one = await t.drafted();
  await setCopy(one, t.RECORD_STUB);
  await voided(one);
  expect((await one.letter()).content).toContain(words);
  return { scope, one };
}
// What main printed in that letter: the notice, in its page and in its values.
async function printNotice(one: Drafted, words: string) {
  const { id, content, liveState } = await one.letter();
  const live = JSON.parse(JSON.stringify(liveState)) as { agreement: { services: { html: string }[] } };
  for (const service of live.agreement.services) service.html = t.RECORD_STUB;
  await db.generatedDocument.update({ where: { id }, data: { content: content.replace("<p>" + words + "</p>", t.RECORD_STUB), liveState: live as unknown as Prisma.InputJsonValue } });
  expect((await one.letter()).content).toContain("Word-native partial");
}
const doc = (words: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: words }] }] });
const publish = (scope: { id: string; name: string }, words: string) => updatePartial(t.ctx, scope.id, { name: scope.name, category: "AGREEMENT", contentJson: doc(words) });
// The agreed version is no longer kept, so the agreed wording cannot be read and Setup's is offered.
async function lose(scope: { id: string; name: string }, words: string) {
  await publish(scope, words);
  await db.templatePartialVersion.deleteMany({ where: { partialId: scope.id, version: 1 } });
  return (await db.templatePartial.findUniqueOrThrow({ where: { id: scope.id } })).version;
}

describe("a letter that is final but not signed, after its scope of work changed (integration)", () => {
  it("goes back to draft when the current wording is taken, so the next envelope holds that wording, and the audit keeps the agreed copy", async () => {
    const { scope, one } = await onWord("ZZ Old words");
    const pin = { partialId: scope.id, version: 1, sha256: "a".repeat(64), storageKey: t.workspaceId + "/template-partials/zz/oakdoc/lost.docx", nested: [] };
    await setCopy(one, t.pinnedStub(pin));
    const seenVersion = await lose(scope, "ZZ New words");
    await takeCurrentScope(t.ctx, { agreementId: one.agreementId, itemId: one.item.id, seenVersion });
    expect(await one.letter()).toMatchObject({ status: "DRAFT" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, resourceId: one.agreementId, action: "SERVICE_AGREEMENT_SCOPE_CHANGED" } });
    expect(audit).toMatchObject({ before: { itemId: one.item.id, partialVersion: 1, partialContentSnapshot: t.pinnedStub(pin), partialPlaceholdersSnapshot: one.item.partialPlaceholdersSnapshot }, after: { partialVersion: seenVersion, letterUnlocked: true } });
    await send(one);
    const after = await one.letter();
    expect(after.status).toBe("FINALIZED");
    expect(after.content).toContain("ZZ New words");
    expect(after.content).not.toContain("ZZ Old words");
  });

  it("is refused with a notice in it after Convert, Convert all, a publish and a restore, everywhere it could go out, and is sent with the agreed words once unlocked", async () => {
    const changes: Record<string, (scope: { id: string; name: string }) => Promise<unknown>> = {
      nothing: async () => null,
      convert: (scope) => convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 1 }),
      "convert all": () => convertAllWordSections(t.ctx),
      publish: (scope) => publish(scope, "ZZ Published since"),
      restore: async (scope) => {
        await publish(scope, "ZZ Published since");
        await restorePartialVersion(t.ctx, { partialId: scope.id, version: 1 });
      },
    };
    for (const [name, change] of Object.entries(changes)) {
      const words = "ZZ Agreed before " + name;
      const { scope, one } = await onWord(words);
      await printNotice(one, words);
      await change(scope);
      await expect(send(one), name).rejects.toThrow("Unlock it");
      const { envelopeId } = await createEnvelopeDraft(t.ctx, { title: "ZZ UX TEST", companyId: t.company.id });
      await expect(addEnvelopeDocument(t.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: one.letterId }, visibility: "EVERYONE" }), name).rejects.toBeInstanceOf(ConflictError);
      await unlockGeneratedDocument(t.ctx, { documentId: one.letterId, reason: "ZZ wording" });
      await send(one);
      const { content } = await one.letter();
      expect(content, name).toContain(words);
      expect(content, name).not.toMatch(/Word-native|ZZ Published since/);
    }
  }, 60_000);

  it("cannot be sent from an envelope that was prepared before, with the notice in it", async () => {
    const { one } = await onWord("ZZ Prepared");
    const { envelopeId } = await send(one);
    expect((await checkGeneratedSources(t.ctx, envelopeId)).map(({ problem }) => problem)).toEqual([null]);
    await printNotice(one, "ZZ Prepared");
    expect((await checkGeneratedSources(t.ctx, envelopeId))[0]!.problem).toContain("Unlock it");
  });

  it("cannot be finalised as a draft that still has the wording from before", async () => {
    const { scope, one } = await onWord("ZZ Drafted words");
    await unlockGeneratedDocument(t.ctx, { documentId: one.letterId, reason: "ZZ wording" });
    const seenVersion = await lose(scope, "ZZ Newer words");
    await takeCurrentScope(t.ctx, { agreementId: one.agreementId, itemId: one.item.id, seenVersion });
    const finalise = () => finaliseGeneratedDocument(t.ctx, { documentId: one.letterId }, { queueSharePointFiling: false });
    await expect(finalise()).rejects.toThrow("other wording");
    await generateEngagementLetter(t.ctx, { agreementId: one.agreementId });
    await finalise();
    expect((await one.letter()).content).toContain("ZZ Newer words");
  });

  it("cannot be finalised when its services were switched on while their wording cannot be read", async () => {
    await t.setLetter(["services"], true);
    try {
      await t.scope({ content: t.RECORD_STUB, contentJson: await t.word(await W.file(W.text("ZZ Never came")), false) });
      const one = await t.drafted();
      const generate = () => generateEngagementLetter(t.ctx, { agreementId: one.agreementId });
      expect((await generate()).status).toBe("GENERATED");
      const { revision, ...stored } = await one.letter();
      const on = toggleSection(readStoredLive(stored)!, "zz-scope", true, "person");
      await saveLiveDocument(t.ctx, { documentId: one.letterId, revision, contentJson: on.doc, liveState: on.state });
      expect((await one.letter()).content).toContain("{{Scope of work for Annual compliance}}");
      await expect(finaliseGeneratedDocument(t.ctx, { documentId: one.letterId })).rejects.toBeInstanceOf(ConflictError);
      await expect(generate()).rejects.toThrow("The scope of work for Annual compliance can't be printed.");
    } finally {
      await t.setLetter(["services"]);
    }
  });

  it("leaves the agreed text alone while the letter is in an envelope or signed, or the agreement is cancelled (one in effect: effective-scope.test.ts)", async () => {
    const { scope, one } = await onWord("ZZ Signed words");
    const { envelopeId } = await send(one);
    const seenVersion = await lose(scope, "ZZ Later words");
    const before = await one.letter();
    const take = () => takeCurrentScope(t.ctx, { agreementId: one.agreementId, itemId: one.item.id, seenVersion });
    for (const status of ["DRAFT", "SENT", "COMPLETED"] as const) {
      await setEnvelope(envelopeId, status);
      await expect(take(), status).rejects.toBeInstanceOf(ConflictError);
    }
    await setEnvelope(envelopeId, "VOIDED");
    await db.serviceAgreement.update({ where: { id: one.agreementId }, data: { status: "CANCELLED" } });
    await expect(take()).rejects.toThrow("cancelled");
    expect(await one.letter()).toEqual(before);
    expect(await db.serviceAgreementItem.findUniqueOrThrow({ where: { id: one.item.id } })).toMatchObject({ partialContentSnapshot: t.RECORD_STUB, partialVersion: 1 });
  });

  it("does not stop a Word letter from Oakcloud, whose page only holds the notice while its file has the wording", async () => {
    const { one } = await onWord("ZZ In Word");
    await db.generatedDocument.update({ where: { id: one.letterId }, data: { content: "<p>ZZ</p>" + t.RECORD_STUB, liveState: undefined, contentJson: { documentEngine: "OAKDOC" } } });
    await db.$executeRaw`UPDATE "GeneratedDocument" SET "liveState" = NULL WHERE "id" = ${one.letterId}`;
    expect((await send(one)).envelopeId).toBeTruthy();
  });
});
