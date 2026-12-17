import "./load-test-env";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { buildGeneratedZip, MAX_ZIP_PRINTED } from "@/server/generation/build-generated-zip";
import { printDocumentPdf } from "@/server/generation/print-document-pdf";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/server/generation/print-document-pdf", () => ({
  printDocumentPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
}));

const created: string[] = [];
const PDF = new Uint8Array([37, 80, 68, 70]);
const GRANTS: [string, PermissionAction][] = [["generation", "READ"]];

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Reviewer" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

async function withPdf(t: { ws: { id: string }; user: { id: string }; ctx: ReturnType<typeof personCtx> }, title: string) {
  const file = await storeFile(t.ctx, { name: title + ".pdf", mimeType: "application/pdf", bytes: PDF });
  return db.generatedDocument.create({
    data: { workspaceId: t.ws.id, title, content: "<p>ZZ UX TEST text</p>", status: "FINALIZED", pdfFileId: file.id, createdById: t.user.id },
  });
}

async function names(bytes: Uint8Array): Promise<string[]> {
  const zip = await JSZip.loadAsync(bytes);
  return Object.keys(zip.files).sort();
}

describe("zip of generated document PDFs", () => {
  beforeEach(() => vi.mocked(printDocumentPdf).mockClear());
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("names two same-titled documents apart", async () => {
    const t = await tenant("gen-zip-names");
    const first = await withPdf(t, "ZZ UX TEST Letter");
    const second = await withPdf(t, "ZZ UX TEST Letter");
    const zip = await buildGeneratedZip(t.ctx, { documentIds: [first.id, second.id] });
    // The file name is the title made safe (sanitizeFileName), then numbered when it repeats.
    expect(await names(zip.bytes)).toEqual(["ZZ-UX-TEST-Letter (2).pdf", "ZZ-UX-TEST-Letter.pdf"]);
    expect(zip.skipped).toEqual([]);
  });

  it("lists a document with no PDF in Not included.txt", async () => {
    const t = await tenant("gen-zip-skip");
    const ok = await withPdf(t, "ZZ UX TEST Ready");
    const blank = await db.generatedDocument.create({
      data: { workspaceId: t.ws.id, title: "ZZ UX TEST Blank", content: "", status: "DRAFT", createdById: t.user.id },
    });
    const zip = await buildGeneratedZip(t.ctx, { documentIds: [ok.id, blank.id] });
    const listed = await names(zip.bytes);
    expect(listed).toContain("Not included.txt");
    const text = await JSZip.loadAsync(zip.bytes).then((archive) => archive.file("Not included.txt")!.async("string"));
    expect(text).toContain("ZZ UX TEST Blank: It has no PDF yet.");
    expect(zip.skipped).toEqual([{ id: blank.id, title: "ZZ UX TEST Blank", code: "no-pdf", reason: "It has no PDF yet." }]);
  });

  it("takes a whole page of ticked documents, not only the first hundred", async () => {
    const t = await tenant("gen-zip-page");
    const real = await withPdf(t, "ZZ UX TEST Real");
    const ids = [real.id, ...Array.from({ length: 149 }, (_, index) => "zz-missing-" + index)];
    const zip = await buildGeneratedZip(t.ctx, { documentIds: ids });
    expect(await names(zip.bytes)).toEqual(["Not included.txt", "ZZ-UX-TEST-Real.pdf"]);
    expect(zip.name).toMatch(/^Generated documents \d{1,2} [A-Z][a-z]{2} \d{4}\.zip$/);
  });

  it("says so when nothing can be included", async () => {
    const t = await tenant("gen-zip-none");
    const blank = await db.generatedDocument.create({
      data: { workspaceId: t.ws.id, title: "ZZ UX TEST Blank", content: "", status: "DRAFT", createdById: t.user.id },
    });
    await expect(buildGeneratedZip(t.ctx, { documentIds: [blank.id] })).rejects.toBeInstanceOf(ConflictError);
  });

  it("never includes another workspace's document", async () => {
    const mine = await tenant("gen-zip-mine");
    const theirs = await tenant("gen-zip-theirs");
    const foreign = await withPdf(theirs, "ZZ UX TEST Foreign");
    const mineDoc = await withPdf(mine, "ZZ UX TEST Mine");
    const zip = await buildGeneratedZip(mine.ctx, { documentIds: [foreign.id, mineDoc.id] });
    expect(await names(zip.bytes)).toEqual(["Not included.txt", "ZZ-UX-TEST-Mine.pdf"]);
    expect(zip.skipped).toEqual([{ id: foreign.id, title: "Unknown document", code: "not-found", reason: "Document not found." }]);
  });

  it("prints at most twenty documents that have no saved PDF", async () => {
    const t = await tenant("gen-zip-cap");
    const ids: string[] = [];
    for (let index = 0; index < MAX_ZIP_PRINTED + 1; index++) {
      const doc = await db.generatedDocument.create({
        data: { workspaceId: t.ws.id, title: "ZZ UX TEST Print " + index, content: "<p>ZZ UX TEST text</p>", status: "DRAFT", createdById: t.user.id },
      });
      ids.push(doc.id);
    }
    const zip = await buildGeneratedZip(t.ctx, { documentIds: ids });
    expect(printDocumentPdf).toHaveBeenCalledTimes(MAX_ZIP_PRINTED);
    expect(zip.skipped).toEqual([
      { id: ids[MAX_ZIP_PRINTED], title: "ZZ UX TEST Print " + MAX_ZIP_PRINTED, code: "print-limit", reason: "No saved PDF yet. Open it, or download fewer at once." },
    ]);
  });
});
