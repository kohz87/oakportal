import "./load-test-env";
import { createHash } from "node:crypto";
import fc from "fast-check";
import JSZip from "jszip";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { DocumentTemplate, DocumentTemplateVersion } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { purgeDocumentTemplates } from "@/server/recycle-bin/purge-document-templates";
import { createTemplate } from "@/server/templates/create-template";
import { readWordTemplateDownload } from "@/server/templates/read-word-template-download";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { updateTemplate } from "@/server/templates/update-template";
import { getTemplateVersion } from "@/server/templates/versions/get-template-version";
import { listTemplateVersions } from "@/server/templates/versions/list-template-versions";
import { restoreTemplateVersion } from "@/server/templates/versions/restore-template-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The audit entry is the last write of every save; failing it shows whether the version written before it is undone.
const audit = vi.hoisted(() => ({ fail: false }));
vi.mock("@/lib/audit/write-audit", async (original) => {
  const real = await original<typeof import("@/lib/audit/write-audit")>();
  return { writeAudit: (...args: Parameters<typeof real.writeAudit>) => (audit.fail ? Promise.reject(new Error("ZZ audit failed")) : real.writeAudit(...args)) };
});

const GRANTS: [string, "CREATE" | "READ" | "UPDATE" | "DELETE"][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["bin", "DELETE"]];
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function person(label: string, grants = GRANTS) {
  const user = await makeVaultUser(label, grants);
  workspaces.push(user.workspaceId);
  return user;
}
const docOf = (...lines: string[]) => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: text === "" ? [] : [{ type: "text", text }] })) });
const input = (name: string, ...lines: string[]) => ({ name, category: "OTHER", pageSize: "A4", contentJson: docOf(...lines) });
const held = ({ name, description, category, compositionType, pageSize, content, contentJson, placeholders, sharePointRelativeFolderPath, resolutionPreset }: DocumentTemplate | DocumentTemplateVersion) => ({
  name, description, category, compositionType, pageSize, content, contentJson, placeholders, sharePointRelativeFolderPath, resolutionPreset,
});
const template = (id: string) => db.documentTemplate.findUniqueOrThrow({ where: { id } });
const versions = (templateId: string) => db.documentTemplateVersion.findMany({ where: { templateId }, orderBy: { version: "asc" } });

async function wordFile(tag: string): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  zip.file(
    "word/document.xml",
    '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/></w:sdtPr><w:sdtContent><w:r><w:t>x</w:t></w:r></w:sdtContent></w:sdt></w:p></w:body></w:document>',
  );
  return zip.generateAsync({ type: "uint8array" });
}

describe("versions of a template (integration)", () => {
  it("keeps a version for each save, field type change and restore, naming who and why", async () => {
    const user = await person("tv-kinds");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Notice", "Meeting on {{meeting.date}}"));
    await updateTemplate(user.ctx, made.id, input("ZZ UX TEST Notice", "Second"), 1);
    await saveTemplateFieldTypes(user.ctx, { templateId: made.id, seenVersion: 2, fields: [{ key: "custom.venue", valueType: "choice", options: ["Hall"] }] });
    expect(await restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1, seenVersion: 3 })).toEqual({ version: 4 });
    expect((await listTemplateVersions(user.ctx, made.id)).map((row) => [row.version, row.reason, row.restoredFrom, row.savedByName])).toEqual([
      [4, "restored", 1, "Mei Ling Tan"], [3, "field_types", null, "Mei Ling Tan"], [2, "saved", null, "Mei Ling Tan"], [1, "created", null, "Mei Ling Tan"],
    ]);
    expect(held(await template(made.id))).toEqual(held(made));
  });

  it("the first change to a template from before history also keeps the text it replaces, once", async () => {
    const user = await person("tv-before");
    const old = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Old", content: "<p>Old</p>", contentJson: docOf("Old"), version: 7, sharePointRelativeFolderPath: "zz/old", resolutionPreset: { subject: "ZZ", sections: [] }, createdById: user.userId } });
    await updateTemplate(user.ctx, old.id, input("ZZ UX TEST Old", "New"));
    await updateTemplate(user.ctx, old.id, input("ZZ UX TEST Old", "Newer"));
    const rows = await versions(old.id);
    expect(rows.map((row) => [row.version, row.reason, row.savedById])).toEqual([[7, "before_history", null], [8, "saved", user.userId], [9, "saved", user.userId]]);
    expect(held(rows[0]!)).toEqual(held(old));
    expect(rows[0]!.createdAt).toEqual(old.updatedAt);
  });

  // The invariant history rests on: whatever is done in whatever order, the version kept under the template's current number is the
  // template as it stands, the numbers have no gap, and restoring version n gives exactly what version n held.
  it("the newest version is always the template itself, whatever the order of saves and restores", async () => {
    const user = await person("tv-property");
    const step = fc.oneof(
      fc.record({ do: fc.constant("save" as const), name: fc.constantFrom("ZZ A", "ZZ B"), line: fc.constantFrom("Plain", "One {{a.b}}", "Two {{c.d}}", "董事 <b>") }),
      fc.record({ do: fc.constant("types" as const), type: fc.constantFrom("date" as const, "text" as const) }),
      fc.record({ do: fc.constant("restore" as const), pick: fc.nat(20) }),
    );
    await fc.assert(
      fc.asyncProperty(fc.array(step, { minLength: 1, maxLength: 7 }), async (steps) => {
        const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Property", "Start {{a.b}}"));
        for (const item of steps) {
          const now = await template(made.id);
          if (item.do === "save") await updateTemplate(user.ctx, made.id, input(item.name, item.line), now.version);
          else if (item.do === "types") await saveTemplateFieldTypes(user.ctx, { templateId: made.id, seenVersion: now.version, fields: [{ key: "a.b", valueType: item.type, options: [] }] });
          else if (now.version > 1) {
            const version = 1 + (item.pick % (now.version - 1));
            await restoreTemplateVersion(user.ctx, { templateId: made.id, version, seenVersion: now.version });
            expect(held(await template(made.id))).toEqual(held(await getTemplateVersion(user.ctx, made.id, version)));
          }
          const [after, rows] = [await template(made.id), await versions(made.id)];
          expect(rows.map((row) => row.version)).toEqual(rows.map((_, index) => index + 1));
          expect(rows.at(-1)!.version).toBe(after.version);
          expect(held(rows.at(-1)!)).toEqual(held(after));
        }
      }),
      { numRuns: 12 },
    );
  });

  it("a restore can itself be restored back", async () => {
    const user = await person("tv-back");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST First", "First"));
    const { value: second } = await updateTemplate(user.ctx, made.id, { ...input("ZZ UX TEST Second", "Second"), pageSize: "LETTER", description: "ZZ" });
    await restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1 });
    expect(held(await template(made.id))).toEqual(held(made));
    await restoreTemplateVersion(user.ctx, { templateId: made.id, version: 2 });
    expect(held(await template(made.id))).toEqual(held(second));
  });

  it("a save that fails leaves no version and no change", async () => {
    const user = await person("tv-fail");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Fail", "First"));
    await updateTemplate(user.ctx, made.id, input("ZZ UX TEST Fail", "Second"));
    const before = [await template(made.id), await versions(made.id)];
    audit.fail = true;
    try {
      await expect(updateTemplate(user.ctx, made.id, input("ZZ UX TEST Fail", "Third"))).rejects.toThrow("ZZ audit failed");
      await expect(saveTemplateFieldTypes(user.ctx, { templateId: made.id, fields: [] })).rejects.toThrow("ZZ audit failed");
      await expect(restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1 })).rejects.toThrow("ZZ audit failed");
      await expect(createTemplate(user.ctx, input("ZZ UX TEST Never", "x"))).rejects.toThrow("ZZ audit failed");
    } finally {
      audit.fail = false;
    }
    expect([await template(made.id), await versions(made.id)]).toEqual(before);
    expect(await db.documentTemplateVersion.count({ where: { workspaceId: user.workspaceId } })).toBe(2);
  });

  // Regression: two people with the same template open overwrote each other without a word.
  it("of two saves at once from the same version one wins and the other is told", async () => {
    const user = await person("tv-race");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Race", "First"));
    const race = async (...tries: (() => Promise<unknown>)[]) => {
      const before = (await template(made.id)).version;
      const results = await Promise.allSettled(tries.map((run) => run()));
      const refused = results.flatMap((result) => (result.status === "rejected" ? [result.reason] : []));
      expect(refused).toHaveLength(tries.length - 1);
      for (const reason of refused) expect(reason).toBeInstanceOf(ConflictError);
      expect((await template(made.id)).version).toBe(before + 1);
    };
    await race(() => updateTemplate(user.ctx, made.id, input("ZZ UX TEST Race", "Mine"), 1), () => updateTemplate(user.ctx, made.id, input("ZZ UX TEST Race", "Yours"), 1));
    await race(
      () => updateTemplate(user.ctx, made.id, input("ZZ UX TEST Race", "Again"), 2),
      () => restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1, seenVersion: 2 }),
      () => saveTemplateFieldTypes(user.ctx, { templateId: made.id, seenVersion: 2, fields: [] }),
    );
    expect(await versions(made.id)).toHaveLength(3);
  });

  it("refuses the current version, a missing one, agents, people without the right, and another workspace", async () => {
    const user = await person("tv-guards");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Guards", "First"));
    await updateTemplate(user.ctx, made.id, input("ZZ UX TEST Guards", "Second"));
    const restore = (ctx: typeof user.ctx, version: number) => restoreTemplateVersion(ctx, { templateId: made.id, version });
    await expect(restore(user.ctx, 2)).rejects.toBeInstanceOf(ValidationError);
    for (const version of [0, 9, 1.5, 99_999_999_999, Number.NaN]) await expect(restore(user.ctx, version)).rejects.toBeInstanceOf(NotFoundError);
    await expect(restore({ ...user.ctx, actor: "agent", channel: "mcp" }, 1)).rejects.toBeInstanceOf(PermissionError);
    const outsider = await person("tv-outsider");
    await expect(restore(outsider.ctx, 1)).rejects.toBeInstanceOf(NotFoundError);
    await expect(getTemplateVersion(outsider.ctx, made.id, 1)).rejects.toBeInstanceOf(NotFoundError);
    expect(await listTemplateVersions(outsider.ctx, made.id)).toEqual([]);
    const reader = await person("tv-reader", [["templates", "READ"]]);
    await expect(restore(reader.ctx, 1)).rejects.toBeInstanceOf(PermissionError);
    const nobody = await person("tv-nobody", []);
    await expect(listTemplateVersions(nobody.ctx, made.id)).rejects.toBeInstanceOf(PermissionError);
    await expect(getTemplateVersion(nobody.ctx, made.id, 1)).rejects.toBeInstanceOf(PermissionError);
    expect((await template(made.id)).version).toBe(2);
  });

  it("the audit entry of a restore names the versions and never the text", async () => {
    const user = await person("tv-audit");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Audit", "Confidential wording"));
    await updateTemplate(user.ctx, made.id, input("ZZ UX TEST Audit", "Other wording"));
    await restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1 });
    const entry = await db.auditLog.findFirstOrThrow({ where: { workspaceId: user.workspaceId, action: "TEMPLATE_VERSION_RESTORED" } });
    expect(entry).toMatchObject({ resourceId: made.id, summary: "Restored version 1 of template ZZ UX TEST Audit", before: { version: 2 }, after: { version: 3, restoredFrom: 1 } });
    expect(JSON.stringify(await db.auditLog.findMany({ where: { workspaceId: user.workspaceId } }))).not.toContain("wording");
  });

  it("removing a template for good removes its versions", async () => {
    const user = await person("tv-purge");
    const { value: made } = await createTemplate(user.ctx, input("ZZ UX TEST Purge", "First"));
    await updateTemplate(user.ctx, made.id, input("ZZ UX TEST Purge", "Second"));
    await db.documentTemplate.update({ where: { id: made.id }, data: { deletedAt: new Date("2026-01-01T00:00:00Z") } });
    await expect(restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1 })).rejects.toBeInstanceOf(NotFoundError);
    expect(await purgeDocumentTemplates(user.ctx, new Date("2026-02-01T00:00:00Z"))).toEqual({ purged: 1, skipped: 0 });
    expect(await versions(made.id)).toEqual([]);
  });

  it("a Word template: each version keeps its own file, which downloads and comes back with a restore", async () => {
    const user = await person("tv-word");
    const [first, second] = [await wordFile("company.name"), await wordFile("company.uen")];
    const key = user.workspaceId + "/templates/oakdoc/zz-first.docx";
    await getStorageProvider().put(key, first);
    const oakDoc = { sha256: createHash("sha256").update(first).digest("hex"), fileName: "ZZ first.docx", fileSize: first.byteLength, storageKey: key, fieldTags: ["company.name"], unsupportedTags: [], schemaVersion: 1 };
    const made = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", content: "", contentJson: { oakDoc, oakDocPartials: [] }, createdById: user.userId } });
    const replace = (seenVersion?: number) => replaceWordTemplateFile(user.ctx, { templateId: made.id, fileName: "ZZ second.docx", bytes: second, seenVersion });
    expect(await replace(1)).toMatchObject({ version: 2 });
    const files = await db.storedFile.count({ where: { workspaceId: user.workspaceId } });
    await expect(replace(1)).rejects.toBeInstanceOf(ConflictError);
    expect(await db.storedFile.count({ where: { workspaceId: user.workspaceId } })).toBe(files);
    expect((await versions(made.id)).map((row) => row.reason)).toEqual(["before_history", "word_file"]);
    const old = await readWordTemplateDownload(user.ctx, made.id, 1);
    expect([old.name, Buffer.from(old.bytes).equals(Buffer.from(first))]).toEqual(["ZZ first.docx", true]);
    await restoreTemplateVersion(user.ctx, { templateId: made.id, version: 1, seenVersion: 2 });
    expect((await template(made.id)).contentJson).toEqual(made.contentJson);
    expect((await readWordTemplateDownload(user.ctx, made.id)).name).toBe("ZZ first.docx");
    // A file that has gone, or is not the one recorded, is never put back.
    await updateFile(user.workspaceId, made.id);
    await expect(restoreTemplateVersion(user.ctx, { templateId: made.id, version: 2 })).rejects.toThrow("The Word file of version 2 can't be found any more");
  });

  async function updateFile(workspaceId: string, templateId: string) {
    const row = await db.documentTemplateVersion.findFirstOrThrow({ where: { workspaceId, templateId, version: 2 } });
    await getStorageProvider().put((row.contentJson as { oakDoc: { storageKey: string } }).oakDoc.storageKey, new Uint8Array([1, 2, 3]));
  }
});
