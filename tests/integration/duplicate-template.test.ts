import "./load-test-env";
import { createHash } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { archiveTemplate } from "@/server/templates/archive-template";
import { createTemplate } from "@/server/templates/create-template";
import { duplicateTemplate } from "@/server/templates/duplicate-template";
import { readWordTemplateDownload } from "@/server/templates/read-word-template-download";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { updateTemplate } from "@/server/templates/update-template";
import { buildDocx } from "@/lib/templates/oak-doc/build-test-docx";
import { makeSectionNode } from "../helpers/make-section-node";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The audit write is the last step of the transaction, so failing it is a failed insert after the file was copied.
const audit = vi.hoisted(() => ({ onWrite: null as null | (() => Promise<void>) }));
vi.mock("@/lib/audit/write-audit", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/audit/write-audit")>();
  return {
    ...real,
    writeAudit: async (...args: Parameters<typeof real.writeAudit>) => {
      await audit.onWrite?.();
      return real.writeAudit(...args);
    },
  };
});

const ALL: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["templates", "DELETE"]];

describe("duplicating a template", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });
  const person = async (label: string, grants = ALL) => {
    const user = await makeVaultUser(label, grants);
    created.push(user.workspaceId);
    return user;
  };
  type Person = Awaited<ReturnType<typeof person>>;
  const paragraph = (...content: object[]) => ({ type: "paragraph", content }) as { type: string };
  const text = (value: string) => ({ type: "text", text: value });
  const section = (id: string, ...content: { type: string }[]) =>
    makeSectionNode(id, { attrs: { title: "ZZ " + id, use: "on", rule: { field: "custom.nominee", op: "equals", value: "Yes" }, numbered: true, pageBreakBefore: false, repeat: null }, content });
  const SECTIONED = {
    type: "doc",
    content: [
      section("opening", paragraph(text("{{company.name}} on {{custom.meetingDate}}, see "), { type: "oakRef", attrs: { sectionId: "closing" } })),
      section("closing", paragraph(text("{{> zz-scope}}"))),
    ],
  };
  const rowOf = (id: string) => db.documentTemplate.findUniqueOrThrow({ where: { id } });
  // Everything a template holds except what a copy is meant to change.
  const kept = (row: Awaited<ReturnType<typeof rowOf>>) => ({ ...row, id: null, name: null, version: null, createdAt: null, updatedAt: null });
  const wordTemplate = async (user: Person, label: string, stored: Uint8Array | null, recorded: Uint8Array) => {
    const storageKey = user.workspaceId + "/templates/oakdoc/" + label + ".docx";
    if (stored) await getStorageProvider().put(storageKey, stored);
    const oakDoc = { storageKey, sha256: createHash("sha256").update(recorded).digest("hex"), fileName: "ZZ UX TEST.docx", fileSize: recorded.byteLength, fieldTags: ["company.name"], unsupportedTags: [], schemaVersion: 1 };
    return db.documentTemplate.create({
      data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", category: "RESOLUTION", content: "<p>Word-format template.</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: user.userId },
    });
  };
  const keyOf = (row: { contentJson: unknown }) => (row.contentJson as { oakDoc: { storageKey: string } }).oakDoc.storageKey;

  it("copies everything but the name, id and version, at version 1, with one audit entry", async () => {
    const user = await person("dup-equal");
    const made = await createTemplate(user.ctx, { name: "ZZ UX TEST Notice", description: "Made up", category: "NOTICE", pageSize: "LETTER", contentJson: { type: "doc", content: [paragraph(text("{{custom.venue}}")), paragraph(text("{{> zz-scope}}"))] } });
    await saveTemplateFieldTypes(user.ctx, { templateId: made.value.id, fields: [{ key: "custom.venue", valueType: "choice", options: ["Office", "Online"] }] });
    await db.documentTemplate.update({
      where: { id: made.value.id },
      data: { sharePointRelativeFolderPath: "ZZ/Notices", resolutionPreset: [{ subject: "ZZ", sections: [] }], isActive: false, compositionType: "RESOLUTION" },
    });
    const source = await rowOf(made.value.id);
    const result = await duplicateTemplate(user.ctx, source.id);
    const copy = await rowOf(result.id);
    expect(copy.id).not.toBe(source.id);
    expect([copy.name, copy.version, source.version]).toEqual(["Copy of ZZ UX TEST Notice", 1, 2]);
    expect(kept(copy)).toEqual(kept(source));
    expect(await rowOf(source.id)).toEqual(source);
    // The copy's own history starts with it, naming where it came from.
    const [first, ...more] = await db.documentTemplateVersion.findMany({ where: { templateId: copy.id } });
    expect(more).toEqual([]);
    expect(first).toMatchObject({ version: 1, reason: "duplicated", details: { sourceTemplateId: source.id, sourceVersion: 2 }, savedById: user.userId, name: copy.name, content: copy.content, contentJson: copy.contentJson, placeholders: copy.placeholders, resolutionPreset: copy.resolutionPreset });
    const entries = await db.auditLog.findMany({ where: { workspaceId: user.workspaceId, action: "TEMPLATE_DUPLICATED" } });
    expect(entries.map((entry) => entry.resourceId)).toEqual([copy.id]);
  });

  it("copies a template that has no editor JSON", async () => {
    const user = await person("dup-null");
    const source = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Old", content: "<p>Old</p>", createdById: user.userId } });
    const copy = await rowOf((await duplicateTemplate(user.ctx, source.id)).id);
    expect(kept(copy)).toEqual(kept(source));
    expect(await db.documentTemplate.count({ where: { id: copy.id, contentJson: { equals: Prisma.DbNull } } })).toBe(1);
  });

  it("gives sections new ids, keeps references and question types, and changing either leaves the other alone", async () => {
    const user = await person("dup-sections");
    const made = await createTemplate(user.ctx, { name: "ZZ UX TEST Sections", category: "OTHER", pageSize: "A4", contentJson: SECTIONED });
    await saveTemplateFieldTypes(user.ctx, { templateId: made.value.id, fields: [{ key: "custom.meetingDate", valueType: "date", options: [] }] });
    const source = await rowOf(made.value.id);
    const copy = await rowOf((await duplicateTemplate(user.ctx, source.id)).id);
    const [first, second] = (copy.contentJson as unknown as typeof SECTIONED).content;
    expect([first!.attrs.id, second!.attrs.id].filter((id) => ["opening", "closing"].includes(id))).toEqual([]);
    const back = (value: unknown) => JSON.parse(JSON.stringify(value).replaceAll(first!.attrs.id, "opening").replaceAll(second!.attrs.id, "closing"));
    expect(back(copy.contentJson)).toEqual(SECTIONED);
    expect(copy.content).toBe(source.content);
    // Each question names the sections that use it, by the copy's own ids.
    expect(back(copy.placeholders)).toEqual(source.placeholders);

    const changed = { name: "ZZ changed", category: "OTHER", pageSize: "A4", contentJson: { type: "doc", content: [paragraph(text("Changed"))] } };
    await updateTemplate(user.ctx, copy.id, changed);
    expect(await rowOf(source.id)).toEqual(source);
    const copyNow = await rowOf(copy.id);
    await updateTemplate(user.ctx, source.id, changed);
    expect(await rowOf(copy.id)).toEqual(copyNow);
  });

  it("gives a Word copy its own file: replacing either one leaves the other's file and record alone", async () => {
    const user = await person("dup-word");
    const bytes = await buildDocx({ body: "<w:p><w:r><w:t>ZZ first</w:t></w:r></w:p>" });
    const next = await buildDocx({ body: "<w:p><w:r><w:t>ZZ second</w:t></w:r></w:p>" });
    const source = await wordTemplate(user, "one", bytes, bytes);
    const copy = await rowOf((await duplicateTemplate(user.ctx, source.id)).id);
    expect(keyOf(copy)).not.toBe(keyOf(source));
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId, storageKey: keyOf(copy) } })).toBe(1);
    const swap = (json: unknown) => JSON.parse(JSON.stringify(json).replace(keyOf(copy), keyOf(source)));
    expect({ ...kept(copy), contentJson: swap(copy.contentJson) }).toEqual(kept(source));
    await replaceWordTemplateFile(user.ctx, { templateId: source.id, fileName: "ZZ second.docx", bytes: next });
    expect(Buffer.from((await readWordTemplateDownload(user.ctx, copy.id)).bytes).equals(Buffer.from(bytes))).toBe(true);
    // The other way round: the copy's own file can go altogether and the original still reads.
    await getStorageProvider().remove(keyOf(copy));
    expect(Buffer.from((await readWordTemplateDownload(user.ctx, source.id)).bytes).equals(Buffer.from(next))).toBe(true);
  });

  it("refuses a Word template whose file is missing or is not the recorded one, and stores nothing", async () => {
    const user = await person("dup-word-bad");
    const bytes = await buildDocx({ body: "<w:p/>" });
    const missing = await wordTemplate(user, "missing", null, bytes);
    const wrong = await wordTemplate(user, "wrong", new Uint8Array([1, 2, 3]), bytes);
    await expect(duplicateTemplate(user.ctx, missing.id)).rejects.toThrow(WORD_TEMPLATE_REFUSAL);
    await expect(duplicateTemplate(user.ctx, wrong.id)).rejects.toThrow(WORD_TEMPLATE_MISMATCH);
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(2);
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(0);
  });

  it("removes the copied file when the insert fails", async () => {
    const user = await person("dup-word-fail");
    const bytes = await buildDocx({ body: "<w:p/>" });
    const source = await wordTemplate(user, "fail", bytes, bytes);
    const filesOnDisk = async () => (await readdir(process.env.STORAGE_PATH!, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile() && join(entry.parentPath, entry.name).includes(user.workspaceId)).length;
    expect(await filesOnDisk()).toBe(1);
    const during: number[] = [];
    audit.onWrite = async () => {
      during.push(await filesOnDisk(), await db.storedFile.count({ where: { workspaceId: user.workspaceId } }));
      throw new Error("audit down");
    };
    try {
      await expect(duplicateTemplate(user.ctx, source.id)).rejects.toThrow("audit down");
    } finally {
      audit.onWrite = null;
    }
    // The copy was there when the insert failed, and is gone afterwards.
    expect(during).toEqual([2, 1]);
    expect(await filesOnDisk()).toBe(1);
    expect(Buffer.from(await getStorageProvider().get(keyOf(source)))).toEqual(Buffer.from(bytes));
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(0);
    expect(await db.documentTemplate.count({ where: { workspaceId: user.workspaceId } })).toBe(1);
  });

  it("is refused for agents, without templates:create, across workspaces, for an archived template and for an id that is not text", async () => {
    const user = await person("dup-guards");
    const made = await createTemplate(user.ctx, { name: "ZZ UX TEST Guard", category: "OTHER", pageSize: "A4" });
    const reader = await person("dup-reader", [["templates", "READ"], ["templates", "UPDATE"]]);
    const readers = await db.documentTemplate.create({ data: { workspaceId: reader.workspaceId, name: "ZZ UX TEST Own", content: "", createdById: reader.userId } });
    const outsider = await person("dup-outsider");
    await expect(duplicateTemplate({ ...user.ctx, actor: "agent", channel: "mcp" }, made.value.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(duplicateTemplate(reader.ctx, readers.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(duplicateTemplate(outsider.ctx, made.value.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(duplicateTemplate(user.ctx, { not: "" })).rejects.toBeInstanceOf(ValidationError);
    await archiveTemplate(user.ctx, made.value.id);
    await expect(duplicateTemplate(user.ctx, made.value.id)).rejects.toBeInstanceOf(NotFoundError);
    for (const ws of [user, reader, outsider]) expect(await db.documentTemplate.count({ where: { workspaceId: ws.workspaceId, name: { startsWith: "Copy of" } } })).toBe(0);
  });
});
