// @vitest-environment node
import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { storeFile } from "@/lib/storage/store-file";
import { WORD_FILE_UNREAD } from "@/lib/templates/word-template-notes";
import { listScopeProblems } from "@/server/agreements/list-scope-problems";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";
import { listWordScopes } from "@/server/catalog/list-word-scopes";
import { readEditorDocx } from "@/server/generation/read-editor-docx";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { loadActiveTemplates } from "@/server/generation/load-active-templates";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { duplicateTemplate } from "@/server/templates/duplicate-template";
import { findWordTemplateStates } from "@/server/templates/find-word-template-states";
import { readUnsupportedTags } from "@/server/templates/read-unsupported-tags";
import { updatePartial } from "@/server/templates/update-partial";
import { partialRestoreProblem } from "@/server/templates/versions/partial-restore-problem";
import { convertAllWordSections } from "@/server/templates/word-section/convert-all-word-sections";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import { readWordSectionState } from "@/server/templates/word-section/read-word-section-state";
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
  t = await makeScopeFixture("word-file-fault");
  const { roleId } = t.ctx;
  for (const action of ["CREATE", "UPDATE"] as const) await db.rolePermission.create({ data: { roleId: roleId!, resource: "templates", action } });
});
afterEach(() => void vi.restoreAllMocks());
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
});

// The disk refuses these files, as when it is out of reach: they are there, and nobody can say what is in them.
const refuse = (code = "EACCES", isHit: (key: string) => boolean = () => true) => {
  const provider = getStorageProvider();
  const read = provider.get.bind(provider);
  const spy = vi.spyOn(Object.getPrototypeOf(provider) as typeof provider, "get").mockImplementation(async (key) => {
    if (isHit(key)) throw Object.assign(new Error(code + ": /srv/zz/" + key), { code });
    return read(key);
  });
  return () => spy.mockRestore();
};
const own = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

describe("a Word file the disk refuses to give (integration)", () => {
  it("counts as lost on no agreement: nothing is offered, and it prints as agreed once the disk is back", async () => {
    for (const status of ["EFFECTIVE", "DRAFT"] as const) {
      // A file read once is kept in memory, so each has its own.
      const agreed = await t.word(await W.file(W.text("ZZ Agreed in Word " + status)));
      const scope = await t.scope({ content: t.RECORD_STUB, contentJson: agreed });
      const pin = t.pinnedStub({ partialId: scope.id, version: 1, sha256: agreed.oakDoc.sha256, storageKey: agreed.oakDoc.storageKey, nested: [] });
      await updatePartial(t.ctx, scope.id, { name: scope.name, category: "AGREEMENT", contentJson: own("ZZ Today in Setup") });
      const { version } = await db.templatePartial.findUniqueOrThrow({ where: { id: scope.id } });
      const one = await t.agreement(scope.id, [pin], 1, status);
      const back = refuse(status === "DRAFT" ? "EIO" : "EACCES");
      expect(await listScopeProblems(t.ctx, one.id)).toMatchObject([{ problem: WORD_FILE_UNREAD, tryAgain: true, mayTake: false, offer: null }]);
      await expect(takeCurrentScope(t.ctx, { agreementId: one.id, itemId: one.items[0]!.id, seenVersion: version })).rejects.toThrow(WORD_FILE_UNREAD);
      const { problems } = await t.open(one.id);
      expect(problems.map((row) => row.message).join(" ")).toContain(WORD_FILE_UNREAD);
      expect(problems.map((row) => row.message).join(" ")).not.toMatch(/Setup has a later wording|to see what to do/);
      back();
      expect(await listScopeProblems(t.ctx, one.id)).toEqual([]);
      expect((await db.serviceAgreementItem.findUniqueOrThrow({ where: { id: one.items[0]!.id } })).partialContentSnapshot).toBe(pin);
    }
  });

  it("does not say that Setup has no wording while only its file can't be read", async () => {
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: await t.word(await W.file(W.text("ZZ Setup words"))), version: 2 });
    const one = await t.agreement(scope.id, [t.RECORD_STUB], 1);
    refuse();
    expect(await listScopeProblems(t.ctx, one.id)).toMatchObject([{ problem: "The version the agreement was made with is not kept here. " + WORD_FILE_UNREAD, tryAgain: true, offer: null, mayTake: false }]);
  });

  it("does not put a notice on a new agreement: it stops, and the agreement can be made when the disk is back", async () => {
    await t.scope({ content: t.RECORD_STUB, contentJson: await t.word(await W.file(W.text("ZZ New agreement words"))) });
    const back = refuse();
    await expect(t.drafted()).rejects.toThrow(WORD_FILE_UNREAD);
    back();
    expect((await t.drafted()).item.partialContentSnapshot).toContain("ZZ New agreement words");
  });

  it("stops Convert and the way back from it with the same words, and Convert goes on afterwards", async () => {
    const contentJson = await t.word(await W.file(W.text("ZZ Convert me")));
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson });
    const back = refuse();
    expect(await readWordSectionState(t.ctx, scope)).toMatchObject({ problem: WORD_FILE_UNREAD, tryAgain: true });
    expect((await listWordScopes(t.ctx)).find((one) => one.id === scope.id)).toMatchObject({ problem: WORD_FILE_UNREAD, tryAgain: true });
    await expect(convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 1 })).rejects.toThrow(WORD_FILE_UNREAD);
    expect((await convertAllWordSections(t.ctx)).find((one) => one.id === scope.id)!.problem).toBe(WORD_FILE_UNREAD);
    expect(await partialRestoreProblem({ content: t.RECORD_STUB, contentJson })).toBe(WORD_FILE_UNREAD);
    back();
    expect(await readWordSectionState(t.ctx, scope)).not.toHaveProperty("problem");
    await convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 1 });
  });

  it("is no missing file of a Word template: it is not asked for again, and nothing about it is remembered", async () => {
    const contentJson = await t.word(await W.file(W.text("ZZ Template") + W.control("agreement.serviceSections", W.text("ZZ"))));
    const template = await db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name: "ZZ UX TEST Word template", category: "LETTER", content: "", contentJson, placeholders: [], createdById: t.userId } });
    const back = refuse();
    expect((await findWordTemplateStates(t.ctx, [template.id])).get(template.id)).toMatchObject({ fileState: "unread", fileReady: false });
    expect((await listGenerationSources(t.ctx)).templates.find((one) => one.id === template.id)).toMatchObject({ wordFileMissing: true, wordFileState: "unread" });
    await expect(loadActiveTemplates(t.ctx, [template.id])).rejects.toThrow(WORD_FILE_UNREAD);
    await expect(duplicateTemplate(t.ctx, template.id)).rejects.toThrow(WORD_FILE_UNREAD);
    await expect(convertWordTemplate(t.ctx, template.id)).rejects.toThrow(WORD_FILE_UNREAD);
    back();
    expect(await readUnsupportedTags(t.ctx, template)).toEqual({ tags: ["agreement.serviceSections"], sure: true });
    expect((await findWordTemplateStates(t.ctx, [template.id])).get(template.id)).toMatchObject({ fileState: "ready" });
  });

  it("does not tell anybody to make a Word document again, nor that its version is gone", async () => {
    const docx = await storeFile(t.ctx, { name: "ZZ.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", bytes: await W.file(W.text("ZZ made")) });
    const doc = await db.generatedDocument.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, title: "ZZ UX TEST Word document", content: "", contentJson: { oakDoc: {} }, docxFileId: docx.id, placeholderData: {}, createdById: t.userId, status: "DRAFT" } });
    for (const number of [1, 2]) await db.generatedDocumentVersion.create({ data: { workspaceId: t.workspaceId, documentId: doc.id, number, revision: number, content: null, contentJson: { oakDoc: {} }, docxFileId: docx.id, reason: "saved", summary: { pageSize: "A4" }, savedById: t.userId } });
    const back = refuse();
    const said = "couldn't be read just now. Try again in a moment.";
    await expect(readGeneratedDocx(t.ctx, { documentId: doc.id })).rejects.toThrow(said);
    await expect(readEditorDocx(t.ctx, { documentId: doc.id })).rejects.toThrow(said);
    await expect(restoreDocumentVersion(t.ctx, { documentId: doc.id, number: 1, seenVersion: 2 })).rejects.toThrow(said);
    back();
    expect((await readGeneratedDocx(t.ctx, { documentId: doc.id })).bytes.byteLength).toBeGreaterThan(0);
  });
});
