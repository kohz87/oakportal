// @vitest-environment node
import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { storeFile } from "@/lib/storage/store-file";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { checkGeneratedSources } from "@/server/esigning/check-generated-sources";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { loadOpenPoints } from "@/server/generation/load-open-points";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { wordSample } from "../helpers/word-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";

vi.mock("@/lib/pdf/convert-docx-to-pdf", async () => {
  const { makePdfBytes } = await import("./helpers/make-pdf-bytes");
  return { convertDocxToPdf: async () => ({ kind: "pdf", bytes: await makePdfBytes(["ZZ Letter"]) }) };
});

const W = wordSample();
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const SECTION = "Word-native partial. Open the Word document to edit its content.";
const COPY = "This scope of work is a Word partial and appears in the OakDoc version of this agreement.";
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeScopeFixture("word-letter-notice");
  const bytes = await W.file(W.text("ZZ Letter") + W.control("agreement.serviceSections", W.text("ZZ Slot")));
  const storageKey = t.workspaceId + "/templates/oakdoc/zz-letter.docx";
  await getStorageProvider().put(storageKey, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "ZZ.docx", fileSize: bytes.byteLength, mimeType: DOCX, fieldTags: [], storageKey, schemaVersion: 1 };
  await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: { oakDoc, oakDocPartials: [] } } });
});
afterEach(() => void vi.restoreAllMocks());
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

// The engagement letter of a new agreement, made from the Word template with the agreed words.
async function letterOf() {
  await t.written("ZZ Agreed words");
  const one = await t.drafted();
  await generateEngagementLetter(t.ctx, { agreementId: one.agreementId });
  const change = async (put: (zip: JSZip) => void) => {
    const zip = await JSZip.loadAsync((await readStoredFile(t.ctx, (await one.letter()).docxFileId!)).bytes);
    put(zip);
    const file = await storeFile(t.ctx, { name: "ZZ.docx", mimeType: DOCX, bytes: await zip.generateAsync({ type: "uint8array" }) });
    await db.generatedDocument.update({ where: { id: one.letterId }, data: { docxFileId: file.id } });
  };
  // As main printed it: the notice where the words of the service stand.
  const spoil = async (notice: string) => {
    const zip = await JSZip.loadAsync((await readStoredFile(t.ctx, (await one.letter()).docxFileId!)).bytes);
    const xml = await zip.file("word/document.xml")!.async("string");
    expect(xml).toContain("ZZ Agreed words");
    await change((file) => file.file("word/document.xml", xml.replace("ZZ Agreed words", notice)));
  };
  const finalise = () => finaliseGeneratedDocument(t.ctx, { documentId: one.letterId }, { queueSharePointFiling: false });
  const envelope = async () => (await createEnvelopeDraft(t.ctx, { title: "ZZ UX TEST", companyId: t.company.id })).envelopeId;
  const add = (envelopeId: string) => addEnvelopeDocument(t.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: one.letterId }, visibility: "EVERYONE" });
  return { ...one, change, spoil, finalise, envelope, add };
}

describe("a Word letter whose file holds a notice for a Word file (integration)", () => {
  it.each([["a section's", SECTION], ["an agreement's copy's", COPY]])("%s: is not finalised, says so on its page, and is right once it is made again", async (_whose, notice) => {
    const one = await letterOf();
    await one.spoil(notice);
    const { title } = await one.letter();
    const said = title + " has a note about a Word file where a scope of work belongs. Make it again from its agreement in Money › Agreements, and read it before it goes out.";
    await expect(one.finalise()).rejects.toThrow(said);
    expect((await one.letter()).status).toBe("DRAFT");
    expect((await getEditableDocument(t.ctx, { documentId: one.letterId })).stops).toEqual([said]);
    expect((await loadOpenPoints(t.ctx, [one.letterId])).get(one.letterId)!.stops).toEqual([said]);
    await generateEngagementLetter(t.ctx, { agreementId: one.agreementId });
    await one.finalise();
  });

  it("that is final already goes into no envelope, stops the one it is in, and is not sent from its agreement; unlocked and made again it goes", async () => {
    const one = await letterOf();
    await one.finalise();
    const isIn = await one.envelope();
    await one.add(isIn);
    await one.spoil(SECTION);
    const said = "has a note about a Word file where a scope of work belongs. Unlock it, make it again from its agreement in Money › Agreements, and read it before it goes out.";
    expect((await checkGeneratedSources(t.ctx, isIn)).map((row) => row.problem)).toEqual([expect.stringContaining(said)]);
    await db.esigningEnvelope.update({ where: { id: isIn }, data: { status: "VOIDED" } });
    await expect(one.add(await one.envelope())).rejects.toThrow(said);
    const count = () => db.esigningEnvelope.count({ where: { workspaceId: t.workspaceId } });
    const before = await count();
    await expect(sendAgreementForSigning(t.ctx, { agreementId: one.agreementId })).rejects.toThrow(said);
    expect(await count()).toBe(before);
    await unlockGeneratedDocument(t.ctx, { documentId: one.letterId, reason: "ZZ UX TEST" });
    expect((await sendAgreementForSigning(t.ctx, { agreementId: one.agreementId })).envelopeId).toBeTruthy();
  });

  it("finds it in a header, a footer, a table and a text box, split over runs", async () => {
    const half = SECTION.length / 2;
    const runs = W.run(SECTION.slice(0, 6), "<w:b/>") + W.run(SECTION.slice(6, half)) + W.run(SECTION.slice(half));
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
    const body = (xml: string) => async (zip: JSZip) => void zip.file("word/document.xml", (await zip.file("word/document.xml")!.async("string")).replace("</w:body>", xml + "</w:body>"));
    const places: Record<string, (zip: JSZip) => unknown> = {
      header: (zip) => zip.file("word/header1.xml", "<w:hdr " + NS + ">" + W.p(runs) + "</w:hdr>"),
      footer: (zip) => zip.file("word/footer3.xml", "<w:ftr " + NS + ">" + W.p(runs) + "</w:ftr>"),
      footnote: (zip) => zip.file("word/footnotes.xml", "<w:footnotes " + NS + "><w:footnote>" + W.p(runs) + "</w:footnote></w:footnotes>"),
    };
    for (const [place, put] of Object.entries(places)) {
      const one = await letterOf();
      await one.change((zip) => void put(zip));
      await expect(one.finalise(), place).rejects.toThrow("has a note about a Word file");
    }
    for (const xml of [W.table([W.row([W.p(runs)])]), W.p(W.run("ZZ ") + "<w:r><w:pict><w:txbxContent>" + W.p(runs) + "</w:txbxContent></w:pict></w:r>" + W.run("after"))]) {
      const one = await letterOf();
      const zip = await JSZip.loadAsync((await readStoredFile(t.ctx, (await one.letter()).docxFileId!)).bytes);
      await body(xml)(zip);
      const text = await zip.file("word/document.xml")!.async("string");
      await one.change((file) => file.file("word/document.xml", text));
      await expect(one.finalise()).rejects.toThrow("has a note about a Word file");
    }
  });

  it("stops with the reason when its file is missing, is no Word file or can't be read just now, and goes on once it can", async () => {
    const one = await letterOf();
    const { docxFileId, title } = await one.letter();
    const stored = await db.storedFile.findUniqueOrThrow({ where: { id: docxFileId! } });
    const provider = getStorageProvider();
    const read = provider.get.bind(provider);
    const get = vi.spyOn(Object.getPrototypeOf(provider) as typeof provider, "get").mockImplementation(async (key) => {
      if (key === stored.storageKey) throw Object.assign(new Error("EIO: i/o error /srv/zz"), { code: "EIO" });
      return read(key);
    });
    await expect(one.finalise()).rejects.toThrow("The Word file of " + title + " couldn't be read just now. Try again in a moment.");
    get.mockRestore();
    const bytes = await provider.get(stored.storageKey);
    await provider.remove(stored.storageKey);
    await expect(one.finalise()).rejects.toThrow("The Word file of " + title + " is missing, so nobody can check what it says. Make it again, and read it before it goes out.");
    await provider.put(stored.storageKey, bytes);
    const plain = await storeFile(t.ctx, { name: "ZZ.docx", mimeType: DOCX, bytes: Buffer.from("ZZ not a zip") });
    await db.generatedDocument.update({ where: { id: one.letterId }, data: { docxFileId: plain.id } });
    await expect(one.finalise()).rejects.toThrow("The Word file of " + title + " can't be read, so nobody can check what it says.");
    await db.generatedDocument.update({ where: { id: one.letterId }, data: { docxFileId } });
    await one.finalise();
  });

  it("leaves a document imported from Oakcloud alone", async () => {
    const one = await letterOf();
    await one.finalise();
    await one.spoil(SECTION);
    const oakDocGenerated = { storageKey: t.workspaceId + "/generated-documents/" + one.letterId + "/zz.docx", sha256: "a".repeat(64), fileSize: 1, fileName: "ZZ.docx" };
    await db.generatedDocument.update({ where: { id: one.letterId }, data: { contentJson: { documentEngine: "OAKDOC", oakDoc: {} }, metadata: { oakDocGenerated } } });
    await one.add(await one.envelope());
  });
});
