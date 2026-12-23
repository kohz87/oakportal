import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { wordSample } from "../helpers/word-sample";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { archiveTemplate } from "@/server/templates/archive-template";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { listConversions } from "@/server/templates/convert-word/list-conversions";
import { renderWordSamplePdf } from "@/server/templates/convert-word/render-word-sample-pdf";
import { loadCompanyDetails } from "@/server/templates/load-company-details";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const W = wordSample();
const pdf = vi.hoisted(() => ({ docx: null as Uint8Array | null }));
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({
  convertDocxToPdf: async (bytes: Uint8Array) => {
    pdf.docx = bytes;
    return { kind: "pdf", bytes: new Uint8Array([37, 80, 68, 70]) };
  },
}));

const CREATE: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"]];
const BODY = W.text("Always") + W.when("fees", W.p(W.run("Secretwording ") + W.field("custom.fees"))) + W.repeat("repeat.directors", W.p(W.field("director.name"))) + W.p(W.run("Paid ") + W.when("fees", W.run("in full")) + W.field("company.name"));

const file = await W.file(BODY, { fees: { field: "custom.fees", operator: "truthy" } });

describe("making an Oakportal version of a Word template", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string, grants = CREATE) => {
    const user = await makeVaultUser(label, grants);
    created.push(user.workspaceId);
    return user;
  };
  const wordTemplate = async (user: Awaited<ReturnType<typeof person>>, stored: Uint8Array | null = file, recorded = file) => {
    const storageKey = user.workspaceId + "/templates/oakdoc/" + Math.random().toString(36).slice(2) + ".docx";
    if (stored) await getStorageProvider().put(storageKey, stored);
    const oakDoc = { storageKey, sha256: createHash("sha256").update(recorded).digest("hex"), fileName: "ZZ.docx", fileSize: recorded.byteLength, fieldTags: ["company.name", "custom.fees"], unsupportedTags: [], schemaVersion: 1 };
    return db.documentTemplate.create({
      data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", description: "Made up", category: "LETTER", pageSize: "LETTER", content: "", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [{ key: "custom.fees", valueType: "currency" }], sharePointRelativeFolderPath: "ZZ/Letters", createdById: user.userId },
    });
  };
  const rowOf = (id: string) => db.documentTemplate.findUniqueOrThrow({ where: { id } });

  // The paper is that of the Word file, whatever its row says: that is what it prints on.
  it("makes a template beside it that is off, with the report in its first version, and leaves the Word template alone", async () => {
    const user = await person("conv-make");
    const source = await wordTemplate(user);
    const made = await convertWordTemplate(user.ctx, source.id);
    const row = await rowOf(made.id);
    expect(row).toMatchObject({ name: "ZZ UX TEST Word (Oakportal)", isActive: false, version: 1, description: "Made up", category: "LETTER", pageSize: "A4", sharePointRelativeFolderPath: "ZZ/Letters", createdById: user.userId });
    expect((row.placeholders as { key: string; valueType?: string }[]).find((one) => one.key === "custom.fees")?.valueType).toBe("currency");
    expect(await rowOf(source.id)).toEqual(source);
    const key = (source.contentJson as { oakDoc: { storageKey: string } }).oakDoc.storageKey;
    expect(Buffer.from(await getStorageProvider().get(key)).equals(Buffer.from(file))).toBe(true);

    const versions = await db.documentTemplateVersion.findMany({ where: { templateId: row.id } });
    expect(versions.map((one) => [one.version, one.reason, one.savedById])).toEqual([[1, "converted", user.userId]]);
    const conversion = await getConversion(user.ctx, row.id);
    expect(conversion).toMatchObject({ sourceTemplateId: source.id, sourceName: "ZZ UX TEST Word", sourceVersion: 1, sourceSha256: createHash("sha256").update(file).digest("hex") });
    expect(conversion!.report.notes.map((note) => note.code)).toEqual(["condition-sentence"]);
    expect(conversion!.report.words).toMatchObject({ ran: true, same: false });
    expect(await getConversion(user.ctx, source.id)).toBeNull();

    // Edited later, the report is still there.
    await updateTemplate(user.ctx, row.id, { name: "ZZ renamed", category: "LETTER", pageSize: "A4", contentJson: row.contentJson });
    expect((await getConversion(user.ctx, row.id))!.sourceTemplateId).toBe(source.id);
    expect((await listConversions(user.ctx, source.id)).map((one) => [one.id, one.name, one.isActive])).toEqual([[row.id, "ZZ renamed", false]]);
    await archiveTemplate(user.ctx, row.id);
    expect(await listConversions(user.ctx, source.id)).toEqual([]);
    expect(await getConversion(user.ctx, row.id)).toBeNull();

    // The audit entry has counts, never wording.
    const [entry, ...more] = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId, action: "TEMPLATE_CONVERTED" } });
    expect(more).toEqual([]);
    expect(entry!.resourceId).toBe(row.id);
    expect(JSON.stringify(entry, (_key, value) => (typeof value === "bigint" ? String(value) : value))).not.toContain("Secretwording");
  });

  it("is refused for agents, without templates:create, in another workspace and for a template that is not Word", async () => {
    const user = await person("conv-guard");
    const source = await wordTemplate(user);
    const reader = await person("conv-reader", [["templates", "READ"], ["templates", "UPDATE"]]);
    const readers = await wordTemplate(reader);
    const outsider = await person("conv-outsider");
    const plain = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ plain", content: "", contentJson: { type: "doc" }, createdById: user.userId } });
    await expect(convertWordTemplate({ ...user.ctx, actor: "agent", channel: "mcp" }, source.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(convertWordTemplate(reader.ctx, readers.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(convertWordTemplate(outsider.ctx, source.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(convertWordTemplate(user.ctx, plain.id)).rejects.toThrow("Only a Word template");
    await expect(convertWordTemplate(user.ctx, { not: "" })).rejects.toBeInstanceOf(ValidationError);
    await expect(renderWordSamplePdf(outsider.ctx, source.id)).rejects.toBeInstanceOf(NotFoundError);
    const made = await convertWordTemplate(user.ctx, source.id);
    expect(await getConversion(outsider.ctx, made.id)).toBeNull();
    expect(await listConversions(outsider.ctx, source.id)).toEqual([]);
    expect(await db.documentTemplate.count({ where: { workspaceId: { in: [reader.workspaceId, outsider.workspaceId] } } })).toBe(1);
  });

  it("makes nothing from a file that is missing, changed, not Word or nested too deeply", async () => {
    const user = await person("conv-bad");
    const deep = await W.file("<w:p>".repeat(1100) + "</w:p>".repeat(1100));
    const junk = new Uint8Array([1, 2, 3]);
    const cases: [Uint8Array | null, Uint8Array, string][] = [[null, file, WORD_TEMPLATE_REFUSAL], [junk, file, WORD_TEMPLATE_MISMATCH], [junk, junk, "not a Word document"], [deep, deep, "too complex"]];
    for (const [stored, recorded, message] of cases) {
      const source = await wordTemplate(user, stored, recorded);
      await expect(convertWordTemplate(user.ctx, source.id)).rejects.toThrow(message);
    }
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(cases.length);
    expect(await db.documentTemplateVersion.count({ where: { workspaceId: user.workspaceId } })).toBe(0);
  });

  it("fills the Word template for the sample company without storing anything, and gives the address in parts", async () => {
    const user = await person("conv-sample");
    const source = await wordTemplate(user);
    const company = await db.company.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Pte. Ltd.", uen: "ZZ" + Date.now(), entityType: "PRIVATE_LIMITED", incorporationDate: new Date("2025-03-01T00:00:00Z"), financialYearEndDay: 31, financialYearEndMonth: 12 } });
    await db.companyAddress.create({ data: { workspaceId: user.workspaceId, companyId: company.id, addressType: "REGISTERED_OFFICE", isCurrent: true, block: "8", streetName: "ZZ Road", postalCode: "123456", fullAddress: "8 ZZ Road Singapore 123456" } });
    const sample = await renderWordSamplePdf(user.ctx, source.id);
    expect(sample.fileName).toBe("ZZ-UX-TEST-Word.pdf");
    expect(pdf.docx!.length).toBeGreaterThan(100);
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(0);
    const details = await loadCompanyDetails(user.ctx, company.id);
    expect(details.firstYearEnd).toBe("2025-12-31");
    expect(details.address).toMatchObject({ block: "8", street: "ZZ Road", postalCode: "123456", letter: expect.stringContaining("ZZ Road") });
  });
});
