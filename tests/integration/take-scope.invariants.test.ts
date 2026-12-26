// @vitest-environment node
import "./load-test-env";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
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
const STATUSES = ["DRAFT", "EFFECTIVE", "CANCELLED"] as const;
const COPIES = ["text", "blank text", "text with a condition", "text with a notice in it", "notice", "notice that names its file"] as const;
const FILES = ["here", "here but not printable", "missing", "changed", "not a Word file"] as const;
const ENVELOPES = ["VOIDED", "DRAFT", "SENT", "COMPLETED"] as const;
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
let count = 0;
const written = {} as Record<"text" | "blank text" | "text with a condition", string>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeScopeFixture("take-scope-states");
  written.text = (await t.written("ZZ Agreed wording")).copy;
  written["blank text"] = (await t.written("")).copy;
  written["text with a condition"] = (await t.written("ZZ Agreed wording {{#if service.endDate}}until then{{/if}}")).copy;
});
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

// A file of its own each time: one that was read once is remembered by its checksum.
async function made(file: (typeof FILES)[number]) {
  const words = "ZZ Agreed wording " + ++count;
  if (file === "not a Word file") return new TextEncoder().encode(words);
  return W.file(W.text(words) + (file === "here but not printable" ? W.control("oakdoc.signature.client", W.text("ZZ Sign")) : ""));
}
const doc = (words: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: words }] }] });

describe("taking other wording for a scope of work, in every state of the agreement, its copy and its file (integration)", () => {
  it("is offered only when nothing of what was agreed is kept, or on a draft, and never changes a letter that was sent or signed", async () => {
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...STATUSES), fc.constantFrom(...COPIES), fc.constantFrom(...FILES), fc.constantFrom(...ENVELOPES), fc.boolean(), fc.boolean(), async (status, copy, file, envelope, hasHistory, hasWording) => {
        // Made and sent as the page does it; only then what the import left is put in its place.
        const bytes = await made(file);
        const word = await t.word(bytes);
        const { scope } = await t.written("ZZ Sent wording");
        const one = await t.drafted();
        const { envelopeId } = await sendAgreementForSigning(t.ctx, { agreementId: one.agreementId });
        await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: envelope } });
        await db.serviceAgreement.update({ where: { id: one.agreementId }, data: { status } });
        await db.templatePartialVersion.deleteMany({ where: { partialId: scope.id } });
        await updatePartial(t.ctx, scope.id, { name: scope.name, category: "AGREEMENT", contentJson: doc("ZZ Today in Setup" + (hasWording ? "" : " {{#if service.endDate}}until then{{/if}}")) });
        await db.templatePartialVersion.deleteMany({ where: { partialId: scope.id, version: 1 } });
        if (hasHistory) await db.templatePartialVersion.create({ data: { workspaceId: t.workspaceId, partialId: scope.id, version: 1, name: scope.name, category: "AGREEMENT", content: t.RECORD_STUB, contentJson: word, reason: "before_history" } });
        const { version } = await db.templatePartial.findUniqueOrThrow({ where: { id: scope.id } });
        const pin = { partialId: scope.id, version: 1, sha256: word.oakDoc.sha256, storageKey: word.oakDoc.storageKey, nested: [] };
        const partialContentSnapshot = { ...written, "text with a notice in it": written.text + t.RECORD_STUB, notice: t.RECORD_STUB, "notice that names its file": t.pinnedStub(pin) }[copy];
        await db.serviceAgreementItem.update({ where: { id: one.item.id }, data: { partialContentSnapshot } });
        const storage = getStorageProvider();
        if (file === "missing") await storage.remove(word.oakDoc.storageKey);
        if (file === "changed") await storage.put(word.oakDoc.storageKey, new TextEncoder().encode("ZZ changed"));

        const isNotice = copy.startsWith("notice");
        const isNamed = copy === "notice that names its file" || hasHistory;
        const canRead = isNamed && (file === "here" || file === "here but not printable");
        const prints = copy === "text" || (isNotice && isNamed && file === "here");
        const mayTake = status === "DRAFT" || (status === "EFFECTIVE" && isNotice && !canRead);
        const ref = { agreementId: one.agreementId, itemId: one.item.id };
        const item = () => db.serviceAgreementItem.findUniqueOrThrow({ where: { id: one.item.id } });
        const state = async () => ({ letter: await one.letter(), versions: await db.generatedDocumentVersion.findMany({ where: { documentId: one.letterId }, orderBy: { id: "asc" } }), sent: await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } }) });

        const problems = await listScopeProblems(t.ctx, one.agreementId);
        expect(problems.length).toBe(prints ? 0 : 1);
        expect(problems.some(({ mayTake: may, offer }) => may && offer !== null)).toBe(!prints && mayTake && hasWording);

        const [before, copyBefore] = [await state(), await item()];
        const isOut = envelope !== "VOIDED";
        const isTaken = !prints && mayTake && hasWording && !(status === "DRAFT" && isOut);
        expect(await takeCurrentScope(t.ctx, { ...ref, seenVersion: version }).then(() => true, () => false)).toBe(isTaken);
        if (!isTaken) expect(await item()).toEqual(copyBefore);
        const reopens = isTaken && status === "DRAFT";
        const kept = async () => (reopens ? expect(await one.letter()).toMatchObject({ status: "DRAFT", content: before.letter.content }) : expect(await state()).toEqual(before));
        await kept();

        // The file comes back: the agreed wording is offered again only where it was taken away, and only when it prints.
        await storage.put(word.oakDoc.storageKey, bytes);
        const isBack = isTaken && isNotice && isNamed && (file === "missing" || file === "changed" || file === "here");
        expect((await listReturnedScopes(t.ctx, one.agreementId)).length).toBe(isBack ? 1 : 0);
        expect(await returnToAgreedScope(t.ctx, ref).then(() => true, () => false)).toBe(isBack);
        if (isBack) expect(await item()).toMatchObject({ partialContentSnapshot, partialVersion: copyBefore.partialVersion });
        await kept();
      }),
      { numRuns: 80 },
    );
  }, 600_000);
});
