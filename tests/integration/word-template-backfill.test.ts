import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { ensureUnsupportedTags } from "@/server/templates/ensure-unsupported-tags";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Counts how often a file is really scanned, using the real scanner.
const scans = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/lib/templates/oak-doc/scan-oak-doc-file", async () => {
  const actual = await vi.importActual<typeof import("@/lib/templates/oak-doc/scan-oak-doc-file")>("@/lib/templates/oak-doc/scan-oak-doc-file");
  return { scanOakDocFile: async (bytes: Uint8Array) => { scans.count += 1; return actual.scanOakDocFile(bytes); } };
});

const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const created: string[] = [];

async function oneTemplate(label: string, bytes: Uint8Array, tags: string[]) {
  const staff = await makeVaultUser(label, [["templates", "READ"], ["templates", "UPDATE"]]);
  created.push(staff.workspaceId);
  const key = staff.workspaceId + "/templates/oakdoc/" + label + ".docx";
  await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "T.docx", fileSize: bytes.byteLength, mimeType: MIME, fieldTags: tags, storageKey: key, schemaVersion: 1 };
  const template = await db.documentTemplate.create({
    data: { workspaceId: staff.workspaceId, name: "T", content: "<p>x</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: staff.userId },
  });
  return { staff, template, oakDoc };
}
async function partialFile(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + '><w:body><w:sdt><w:sdtPr><w:tag w:val="oakdoc.partial:abc"/></w:sdtPr><w:sdtContent><w:p/></w:sdtContent></w:sdt></w:body></w:document>');
  return zip.generateAsync({ type: "uint8array" });
}

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
});

describe("saving what a Word template needs", () => {
  it("saves it once, without changing the template's updated time", async () => {
    const { staff, template } = await oneTemplate("bf-save", await partialFile(), ["company.name"]);
    const before = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    const tags = await ensureUnsupportedTags(staff.ctx, { id: template.id, contentJson: before.contentJson, updatedAt: before.updatedAt });
    expect(tags).toEqual(["oakdoc.partial:abc"]);
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    expect((after.contentJson as { oakDoc: { unsupportedTags: string[] } }).oakDoc.unsupportedTags).toEqual(["oakdoc.partial:abc"]);
    expect(after.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    expect(after.version).toBe(before.version);
  });

  it("does not write over a file that was replaced while it was being read", async () => {
    const { staff, template } = await oneTemplate("bf-race", await partialFile(), ["company.name"]);
    const stale = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    // Another person replaces the Word file after the row was read.
    const replaced = { ...(stale.contentJson as { oakDoc: object }).oakDoc, sha256: "b".repeat(64), unsupportedTags: [] };
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: { oakDoc: replaced, oakDocPartials: [] } } });
    await ensureUnsupportedTags(staff.ctx, { id: template.id, contentJson: stale.contentJson, updatedAt: stale.updatedAt });
    const after = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    expect(after.contentJson).toEqual({ oakDoc: replaced, oakDocPartials: [] });
  });

  it("does not scan a file it could not read again for a while", async () => {
    const { staff, template } = await oneTemplate("bf-fail", new TextEncoder().encode("this is not a zip"), ["company.name", "oakdoc.partial:x"]);
    const row = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    const first = scans.count;
    expect(await ensureUnsupportedTags(staff.ctx, { id: template.id, contentJson: row.contentJson })).toEqual(["oakdoc.partial:x"]);
    expect(scans.count).toBe(first + 1);
    expect(await ensureUnsupportedTags(staff.ctx, { id: template.id, contentJson: row.contentJson })).toEqual(["oakdoc.partial:x"]);
    expect(scans.count).toBe(first + 1);
  });
});
