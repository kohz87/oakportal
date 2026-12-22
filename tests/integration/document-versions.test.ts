import "./load-test-env";
import { createHash } from "node:crypto";
import fc from "fast-check";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeneratedDocument, GeneratedDocumentVersion } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { documentVersionSummarySchema } from "@/lib/live-doc/document-version-summary";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { storeFile } from "@/lib/storage/store-file";
import { buildDocx } from "@/lib/templates/oak-doc/build-test-docx";
import { archiveGeneratedDocument } from "@/server/generation/archive-generated-document";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { readEditorDocx } from "@/server/generation/read-editor-docx";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { saveWordDocumentContent } from "@/server/generation/save-word-document-content";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { compareDocumentVersions } from "@/server/generation/versions/compare-document-versions";
import { getDocumentVersion } from "@/server/generation/versions/get-document-version";
import { listDocumentVersions } from "@/server/generation/versions/list-document-versions";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { purgeGeneratedDocuments } from "@/server/recycle-bin/purge-generated-documents";
import { readPlaceholderValues } from "@/server/automations/actions/records/read-placeholder-values";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

const PDF = "%PDF-1.4 ";
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => new TextEncoder().encode(PDF + Math.random())) }));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: vi.fn(async () => ({ kind: "pdf", bytes: new TextEncoder().encode(PDF + Math.random()) })) }));
// The audit entry is the last write of every save; failing it shows whether everything written before it is undone.
const audit = vi.hoisted(() => ({ fail: false }));
vi.mock("@/lib/audit/write-audit", async (original) => {
  const real = await original<typeof import("@/lib/audit/write-audit")>();
  return { writeAudit: (...args: Parameters<typeof real.writeAudit>) => (audit.fail ? Promise.reject(new Error("ZZ audit failed")) : real.writeAudit(...args)) };
});

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"],
  ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"], ["bin", "DELETE"],
];
const workspaces: string[] = [];
beforeEach(() => {
  audit.fail = false;
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function person(label: string, grants = GRANTS) {
  const user = await makeVaultUser(label, grants);
  workspaces.push(user.workspaceId);
  return user;
}
type Person = Awaited<ReturnType<typeof person>>;
const read = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
const versions = (documentId: string) => db.generatedDocumentVersion.findMany({ where: { documentId }, orderBy: { number: "asc" } });
const missingOf = async (documentId: string) => (await db.documentGenerationBatchItem.findFirstOrThrow({ where: { generatedDocumentId: documentId } })).validationDiagnostics;
const files = (user: Person) => db.storedFile.count({ where: { workspaceId: user.workspaceId } });
const word = (...lines: string[]) => buildDocx({ body: lines.map((line) => "<w:p><w:r><w:t>" + line + "</w:t></w:r></w:p>").join("") });

// A draft from before versions existed.
async function oldDraft(user: Person, more: Partial<GeneratedDocument> = {}) {
  const pdf = await storeFile(user.ctx, { name: "zz.pdf", mimeType: "application/pdf", bytes: new TextEncoder().encode(PDF + "old") });
  return db.generatedDocument.create({
    data: { workspaceId: user.workspaceId, title: "ZZ UX TEST Minutes", content: wrapDocumentHtml("<p>First text</p>"), companyId: user.company.id, pdfFileId: pdf.id, createdById: user.userId, ...more } as never,
  });
}
async function oldWordDraft(user: Person, ...lines: string[]) {
  const docx = await storeFile(user.ctx, { name: "zz.docx", mimeType: DOCX, bytes: await word(...lines) });
  return oldDraft(user, { content: "", contentJson: { oakDoc: { fileName: "zz.docx" } }, docxFileId: docx.id });
}
// A draft made from a template that asks for one field, which has no answer.
async function madeDraft(user: Person, pageSize: "A4" | "LETTER" = "A4") {
  const template = await db.documentTemplate.create({
    data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Notice", content: "<p>Meeting at {{custom.venue}}</p>", placeholders: ["custom.venue"], pageSize, createdById: user.userId },
  });
  const started = await startGenerationBatch(user.ctx, { templateIds: [template.id], companyIds: [user.company.id], masterValues: {} });
  const ref = { batchId: started.batchId, itemId: started.items[0]!.itemId };
  expect((await renderBatchItem(user.ctx, ref)).message).toBe("");
  return { template, ref, documentId: started.items[0]!.documentId };
}
async function putInEnvelope(user: Person, documentId: string, status: "SENT" | "VOIDED") {
  const envelope = await db.esigningEnvelope.create({ data: { workspaceId: user.workspaceId, createdById: user.userId, title: "ZZ UX TEST", status, certificateId: "zz-" + uniqueSuffix() } });
  await db.esigningEnvelopeDocument.create({
    data: { workspaceId: user.workspaceId, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId: documentId, fileName: "zz.pdf", originalHash: "h", pageCount: 1, sortOrder: 0, fileSize: 1 },
  });
  return envelope;
}
const save = async (user: Person, id: string, text: string) => updateDocumentContent(user.ctx, { documentId: id, revision: (await read(id)).revision, html: "<p>" + text + "</p>" });
const restore = async (user: Person, documentId: string, number: number) => restoreDocumentVersion(user.ctx, { documentId, number, seenVersion: (await versions(documentId)).length });
const heldBy = (row: GeneratedDocument | GeneratedDocumentVersion) => ({ content: row.content, contentJson: row.contentJson, liveState: row.liveState, pdfFileId: row.pdfFileId });

describe("versions of a document (integration)", () => {
  // The invariant history rests on: whatever is done in whatever order, the newest version is the document as it stands, the numbers have
  // no gap, and restoring version n gives exactly what version n held, page size and unfilled fields included.
  it("the newest version is always the document itself, whatever the order of saves, restores, finalising and making it again", async () => {
    const user = await person("dv-property");
    const step = fc.oneof(
      fc.record({ do: fc.constant("save" as const), text: fc.constantFrom("One", "Two {{custom.venue}}", "董事 &lt;b&gt;") }),
      fc.record({ do: fc.constant("remake" as const), size: fc.constantFrom("A4" as const, "LETTER" as const) }),
      fc.record({ do: fc.constant("finalise" as const) }),
      fc.record({ do: fc.constant("restore" as const), pick: fc.nat(20) }),
    );
    await fc.assert(
      fc.asyncProperty(fc.array(step, { minLength: 1, maxLength: 6 }), async (steps) => {
        const { template, ref, documentId } = await madeDraft(user);
        for (const item of steps) {
          const kept = await versions(documentId);
          if (item.do === "save") await save(user, documentId, item.text);
          else if (item.do === "remake") {
            await db.documentTemplate.update({ where: { id: template.id }, data: { pageSize: item.size } });
            await renderBatchItem(user.ctx, ref);
          } else if (item.do === "finalise") {
            const { missing } = (await missingOf(documentId)) as { missing: string[] };
            if (missing.length > 0) await expect(finaliseGeneratedDocument(user.ctx, { documentId })).rejects.toBeInstanceOf(ConflictError);
            else {
              await finaliseGeneratedDocument(user.ctx, { documentId });
              await unlockGeneratedDocument(user.ctx, { documentId, reason: "ZZ again" });
            }
          } else if (kept.length > 1) {
            const old = kept[item.pick % (kept.length - 1)]!;
            await restore(user, documentId, old.number);
            const now = await read(documentId);
            expect(heldBy(now)).toEqual(heldBy(old));
            expect({ pageSize: now.pageSize, diagnostics: await missingOf(documentId), placeholderData: now.placeholderData }).toEqual(old.summary);
          }
          const [now, rows] = [await read(documentId), await versions(documentId)];
          expect(rows.map((row) => row.number)).toEqual(rows.map((_, index) => index + 1));
          expect(heldBy(rows.at(-1)!)).toEqual(heldBy(now));
          expect(documentVersionSummarySchema.parse(rows.at(-1)!.summary)).toEqual({ pageSize: now.pageSize, diagnostics: await missingOf(documentId), placeholderData: now.placeholderData });
        }
      }),
      { numRuns: 8 },
    );
  }, 90_000);

  it("a text document: edit, compare, restore and restore back, naming who and why", async () => {
    const user = await person("dv-text");
    const doc = await oldDraft(user);
    await save(user, doc.id, "First text, changed");
    await save(user, doc.id, "Third text");
    const rows = await versions(doc.id);
    expect(rows.map((row) => [row.number, row.reason, row.savedById])).toEqual([[1, "before_history", null], [2, "saved", user.userId], [3, "saved", user.userId]]);
    expect(rows[0]!.createdAt).toEqual(doc.updatedAt);
    expect(heldBy(rows[0]!)).toEqual(heldBy(doc));

    const compared = await compareDocumentVersions(user.ctx, doc.id, 2, 1);
    expect(compared).toMatchObject({ word: false, unreadable: [], changes: [] });
    expect(compared.rows!.map((row) => row.parts)).toEqual([[{ kind: "same", text: "First text" }, { kind: "added", text: ", changed" }]]);

    expect(await restore(user, doc.id, 1)).toEqual({ number: 4 });
    expect(heldBy(await read(doc.id))).toEqual(heldBy(doc));
    await restore(user, doc.id, 3);
    expect((await read(doc.id)).content).toContain("Third text");
    expect((await listDocumentVersions(user.ctx, doc.id)).map((row) => [row.number, row.reason, row.restoredFrom, row.savedByName]).slice(0, 2)).toEqual([[5, "restored", 3, "Mei Ling Tan"], [4, "restored", 1, "Mei Ling Tan"]]);
  });

  it("a Word document: edit, compare, restore, with the very file it had", async () => {
    const user = await person("dv-word");
    const doc = await oldWordDraft(user, "The fee is S$100", "Signed");
    const first = Buffer.from(await readEditorDocx(user.ctx, { documentId: doc.id }));
    await saveWordDocumentContent(user.ctx, { documentId: doc.id, revision: 0, bytes: await word("The fee is S$250", "Signed") });
    const compared = await compareDocumentVersions(user.ctx, doc.id, 1, 2);
    expect(compared.word).toBe(true);
    expect(compared.rows!.map((row) => row.kind)).toEqual(["changed", "same"]);
    expect(compared.rows![0]!.parts.filter((part) => part.kind !== "same")).toEqual([{ kind: "removed", text: "100" }, { kind: "added", text: "250" }]);
    await restore(user, doc.id, 1);
    expect(await read(doc.id)).toMatchObject({ docxFileId: doc.docxFileId, pdfFileId: doc.pdfFileId });
    expect(Buffer.from((await readGeneratedDocx(user.ctx, { documentId: doc.id })).bytes).equals(first)).toBe(true);
  });

  it("a document imported from Oakcloud goes back to the file it was imported with, and purging removes that file too", async () => {
    const user = await person("dv-imported");
    const id = "zzimp" + uniqueSuffix().replace(/[^a-z0-9]/gi, "").toLowerCase();
    const key = user.workspaceId + "/generated-documents/" + id + "/oakdoc/a.docx";
    const original = await word("Imported text");
    const oakDocGenerated = { storageKey: key, sha256: createHash("sha256").update(original).digest("hex"), fileSize: original.byteLength };
    await getStorageProvider().put(key, original);
    await oldDraft(user, { id, content: "", contentJson: { documentEngine: "OAKDOC" }, metadata: { oakDocGenerated } });
    await saveWordDocumentContent(user.ctx, { documentId: id, revision: 0, bytes: await word("Edited text") });
    expect((await compareDocumentVersions(user.ctx, id, 1, 2)).rows!.map((row) => row.kind)).toEqual(["changed"]);
    await restore(user, id, 1);
    expect(Buffer.from(await readEditorDocx(user.ctx, { documentId: id })).equals(Buffer.from(original))).toBe(true);
    await db.generatedDocument.update({ where: { id }, data: { deletedAt: new Date("2020-01-01") } });
    expect(await purgeGeneratedDocuments(user.ctx, new Date())).toEqual({ purged: 1, skipped: 0 });
    expect(await getStorageProvider().exists(key)).toBe(false);
    expect(await files(user)).toBe(0);
  });

  it("fields missing in the version put back block finalising again", async () => {
    const user = await person("dv-missing");
    const { documentId } = await madeDraft(user);
    await save(user, documentId, "Meeting at ZZ Hall");
    await restore(user, documentId, 1);
    await expect(finaliseGeneratedDocument(user.ctx, { documentId })).rejects.toThrow(/placeholders have no value/);
    await restore(user, documentId, 2);
    await finaliseGeneratedDocument(user.ctx, { documentId });
    expect((await versions(documentId)).map((row) => row.reason)).toEqual(["made", "saved", "restored", "restored", "finalised"]);
  });

  // Regression: the text went back and the values did not, so an automation read the values of another text.
  it("an older version brings back the values it was filled with; one that never kept them leaves none", async () => {
    const user = await person("dv-values");
    const { template, ref, documentId } = await madeDraft(user);
    const envelope = await putInEnvelope(user, documentId, "VOIDED");
    const venue = () => readPlaceholderValues(user.ctx, envelope.id, "venue");
    await db.generatedDocument.update({ where: { id: documentId }, data: { placeholderData: { venue: "ZZ Hall" } } });
    await save(user, documentId, "Meeting at ZZ Hall");
    await renderBatchItem(user.ctx, ref);
    expect([template.name, await venue()]).toEqual(["ZZ UX TEST Notice", []]);
    await restore(user, documentId, 2);
    expect(await venue()).toEqual(["ZZ Hall"]);
    await db.generatedDocumentVersion.updateMany({ where: { documentId, number: 1 }, data: { summary: { pageSize: "A4", diagnostics: null } } });
    await restore(user, documentId, 1);
    expect((await read(documentId)).placeholderData).toBeNull();
  });

  it("refuses to restore when finalised, archived, out for signing, out of date, by an agent, without permission or from another workspace", async () => {
    const user = await person("dv-refuse");
    const doc = await oldDraft(user);
    await save(user, doc.id, "Second");
    const input = { documentId: doc.id, number: 1, seenVersion: 2 };
    const refused = async (run: () => Promise<unknown>, kind: new (...args: never[]) => Error, text: string) => {
      const [before, kept] = [await read(doc.id), await versions(doc.id)];
      const err = await run().then(() => null, (thrown: unknown) => thrown);
      expect(err).toBeInstanceOf(kind);
      expect((err as Error).message).toContain(text);
      expect([await read(doc.id), await versions(doc.id)]).toEqual([before, kept]);
    };
    await refused(() => restoreDocumentVersion(user.ctx, { ...input, seenVersion: 1 }), ConflictError, "changed by someone else");
    await refused(() => restoreDocumentVersion(user.ctx, { ...input, number: 2 }), ValidationError, "already the current version");
    await refused(() => restoreDocumentVersion(user.ctx, { ...input, number: 9 }), NotFoundError, "not found");
    await refused(() => restoreDocumentVersion({ ...user.ctx, actor: "agent" }, input), PermissionError, "Agents");
    const reader = await person("dv-reader", [["generation", "READ"]]);
    await refused(() => restoreDocumentVersion({ ...reader.ctx, workspaceId: user.workspaceId }, input), PermissionError, "");
    const other = await person("dv-other");
    await refused(() => restoreDocumentVersion(other.ctx, input), NotFoundError, "not found");
    await expect(getDocumentVersion(other.ctx, doc.id, 1)).rejects.toBeInstanceOf(NotFoundError);
    expect(await listDocumentVersions(other.ctx, doc.id)).toEqual([]);

    // A draft can be in a sent envelope: finalised, added to a draft envelope, unlocked, then sent.
    const envelope = await putInEnvelope(user, doc.id, "SENT");
    await refused(() => restoreDocumentVersion(user.ctx, input), ConflictError, "out for signing");
    await refused(() => save(user, doc.id, "Changed under the signers"), ConflictError, "out for signing");
    await db.esigningEnvelope.update({ where: { id: envelope.id }, data: { status: "VOIDED" } });

    await finaliseGeneratedDocument(user.ctx, { documentId: doc.id });
    await refused(() => restoreDocumentVersion(user.ctx, { ...input, seenVersion: 3 }), ConflictError, "Unlock the document first");
    await archiveGeneratedDocument(user.ctx, { documentId: doc.id });
    await refused(() => restoreDocumentVersion(user.ctx, { ...input, seenVersion: 3 }), ConflictError, "Unarchive the document first");
  });

  it("a template's new page size and name reach no document already made; an older document still follows its template's size", async () => {
    const user = await person("dv-page");
    const { template, documentId } = await madeDraft(user, "LETTER");
    const older = await oldDraft(user, { templateId: template.id });
    await db.documentTemplate.update({ where: { id: template.id }, data: { pageSize: "A4", name: "ZZ UX TEST Renamed" } });
    const printed = async (id: string) => {
      vi.mocked(htmlToPdf).mockClear();
      await save(user, id, "ZZ Hall");
      return vi.mocked(htmlToPdf).mock.calls[0]![0].pageSize;
    };
    expect(await printed(documentId)).toBe("LETTER");
    expect(await printed(older.id)).toBe("A4");
    expect((await getGeneratedDocument(user.ctx, { documentId })).document.templateName).toBe("ZZ UX TEST Notice");
    expect((await getGeneratedDocument(user.ctx, { documentId: older.id })).document.templateName).toBe("ZZ UX TEST Renamed");
  });

  it("keeps every file a version names, says so when one is lost, prints a lost PDF again, and purging removes them all", async () => {
    const user = await person("dv-files");
    const doc = await oldWordDraft(user, "One");
    await saveWordDocumentContent(user.ctx, { documentId: doc.id, revision: 0, bytes: await word("Two") });
    expect(await files(user)).toBe(4);
    const lost = await db.storedFile.findUniqueOrThrow({ where: { id: doc.docxFileId! } });
    await getStorageProvider().remove(lost.storageKey);
    expect(await compareDocumentVersions(user.ctx, doc.id, 1, 2)).toMatchObject({ rows: null, unreadable: [1] });
    await expect(restore(user, doc.id, 1)).rejects.toThrow("The Word file of version 1 can't be found any more");

    const text = await oldDraft(user);
    await save(user, text.id, "Second");
    await getStorageProvider().remove((await db.storedFile.findUniqueOrThrow({ where: { id: text.pdfFileId! } })).storageKey);
    await restore(user, text.id, 1);
    expect((await read(text.id)).pdfFileId).not.toBe(text.pdfFileId);

    const keys = (await db.storedFile.findMany({ where: { workspaceId: user.workspaceId } })).map((file) => file.storageKey);
    await db.generatedDocument.updateMany({ where: { workspaceId: user.workspaceId }, data: { deletedAt: new Date("2020-01-01") } });
    expect(await purgeGeneratedDocuments(user.ctx, new Date())).toEqual({ purged: 2, skipped: 0 });
    expect(await files(user)).toBe(0);
    expect(await db.generatedDocumentVersion.count({ where: { workspaceId: user.workspaceId } })).toBe(0);
    for (const key of keys) expect(await getStorageProvider().exists(key)).toBe(false);
  });

  // Regression: the PDF printed for a save that was then refused stayed in storage, with whatever the refused text said.
  it("a failed save, restore or finalise leaves no version and no file; of two saves at once one wins and one is told", async () => {
    const user = await person("dv-failed");
    const doc = await oldDraft(user, { content: wrapDocumentHtml("<p>First</p>") });
    await save(user, doc.id, "Second");
    const [before, stored] = [await versions(doc.id), await files(user)];
    audit.fail = true;
    await expect(save(user, doc.id, "Third")).rejects.toThrow("ZZ audit failed");
    await expect(restore(user, doc.id, 1)).rejects.toThrow("ZZ audit failed");
    await expect(finaliseGeneratedDocument(user.ctx, { documentId: doc.id })).rejects.toThrow("ZZ audit failed");
    audit.fail = false;
    expect(await versions(doc.id)).toEqual(before);
    expect(await files(user)).toBe(stored);

    const { revision } = await read(doc.id);
    const both = await Promise.allSettled(["A", "B"].map((text) => updateDocumentContent(user.ctx, { documentId: doc.id, revision, html: "<p>" + text + "</p>" })));
    expect(both.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(both.find((result) => result.status === "rejected")).toMatchObject({ reason: expect.any(ConflictError) });
    expect((await versions(doc.id)).map((row) => row.number)).toEqual([1, 2, 3]);
    expect(await files(user)).toBe(stored + 1);
  });

  // Regression: the PDF printed for a document that was finalised meanwhile stayed in storage.
  it("making a document again, refused because it was finalised meanwhile, leaves no file", async () => {
    const user = await person("dv-orphan");
    const { ref, documentId } = await madeDraft(user);
    const stored = await files(user);
    vi.mocked(htmlToPdf).mockImplementationOnce(async () => {
      await db.generatedDocument.update({ where: { id: documentId }, data: { status: "FINALIZED" } });
      return new TextEncoder().encode(PDF + "refused");
    });
    expect(await renderBatchItem(user.ctx, ref)).toMatchObject({ status: "FAILED" });
    expect(await files(user)).toBe(stored);
  });

  it("no audit entry quotes the document", async () => {
    const user = await person("dv-audit");
    const { documentId } = await madeDraft(user);
    await save(user, documentId, "Secretword one");
    await save(user, documentId, "Secretword two");
    await restore(user, documentId, 2);
    await finaliseGeneratedDocument(user.ctx, { documentId });
    const entries = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId } });
    expect(entries.map((entry) => entry.action)).toContain("DOCUMENT_VERSION_RESTORED");
    expect(JSON.stringify(entries)).not.toContain("Secretword");
    expect(entries.find((entry) => entry.action === "DOCUMENT_VERSION_RESTORED")?.summary).toMatch(/^Restored version 2 of /);
  });
});
