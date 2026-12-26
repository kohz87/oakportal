import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { buildDocx } from "@/lib/templates/oak-doc/build-test-docx";
import { createPartial } from "@/server/templates/create-partial";
import { createTemplate } from "@/server/templates/create-template";
import { closeOlderConversion } from "@/server/templates/convert-word/close-older-conversion";
import { composeTemplate } from "@/server/templates/compose/compose-template";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { duplicateTemplate } from "@/server/templates/duplicate-template";
import { replaceWordTemplateFile } from "@/server/templates/replace-word-template-file";
import { saveTemplateFieldTypes } from "@/server/templates/save-template-field-types";
import { saveTemplateResolutions } from "@/server/templates/save-template-resolutions";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import { updatePartial } from "@/server/templates/update-partial";
import { updateTemplate } from "@/server/templates/update-template";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { restoreTemplateVersion } from "@/server/templates/versions/restore-template-version";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { listVersionWriters } from "../lint/list-version-writers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

type User = Awaited<ReturnType<typeof makeVaultUser>>;
type Kind = "template" | "partial";
const docOf = (text: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
const template = (text: string) => ({ name: "ZZ UX TEST Notice", category: "OTHER", pageSize: "A4", contentJson: docOf(text) });
const clause = (name: string, text: string) => ({ name, displayName: "ZZ UX TEST clause", category: "OTHER", contentJson: docOf(text) });
const newTemplate = async (user: User) => (await createTemplate(user.ctx, template("First {{custom.venue}}"))).value.id;

// What each file that writes a template or a clause does, run for real. Returns the row it wrote.
const RUNS: Record<string, { kind: Kind; reason: string; run: (user: User) => Promise<string> }> = {
  "src/server/templates/insert-template.ts": { kind: "template", reason: "created", run: newTemplate },
  "src/server/templates/update-template.ts": {
    kind: "template", reason: "saved",
    run: async (user) => (await updateTemplate(user.ctx, await newTemplate(user), template("Second"))).value.id,
  },
  "src/server/templates/save-template-field-types.ts": {
    kind: "template", reason: "field_types",
    run: async (user) => {
      const templateId = await newTemplate(user);
      await saveTemplateFieldTypes(user.ctx, { templateId, fields: [{ key: "custom.venue", valueType: "date", options: [] }] });
      return templateId;
    },
  },
  "src/server/templates/save-template-resolutions.ts": {
    kind: "template", reason: "resolutions",
    run: async (user) => {
      const attrs = { ...newSectionAttrs("a", "ZZ resolutions", "on"), repeat: "resolutions" };
      const contentJson = { type: "doc", content: [{ type: "oakSection", attrs, content: docOf("{{resolution.items}}").content }] };
      const { id, version } = (await createTemplate(user.ctx, { ...template(""), contentJson })).value;
      await saveTemplateResolutions(user.ctx, { templateId: id, seenVersion: version, list: { subject: "", items: [{ id: "zz1", kind: "CUSTOM", heading: "ZZ Accounts", body: "That the accounts be approved." }] } });
      return id;
    },
  },
  "src/server/templates/compose/share-sections.ts": {
    kind: "template", reason: "shared",
    run: async (user) => {
      const contentJson = { type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("a", "ZZ shared part", "on"), content: docOf("First {{custom.venue}}").content }] };
      const { id } = (await createTemplate(user.ctx, { ...template(""), contentJson })).value;
      await composeTemplate(user.ctx, { name: "ZZ UX TEST new", picks: [{ templateId: id, version: 1, piece: 0, mode: "linked" }], answers: [] });
      return id;
    },
  },
  "src/server/templates/versions/restore-template-version.ts": {
    kind: "template", reason: "restored",
    run: async (user) => {
      const templateId = await newTemplate(user);
      await updateTemplate(user.ctx, templateId, template("Second"));
      await restoreTemplateVersion(user.ctx, { templateId, version: 1 });
      return templateId;
    },
  },
  "src/server/templates/replace-word-template-file.ts": {
    kind: "template", reason: "word_file",
    run: async (user) => {
      const bytes = await buildDocx({ body: "<w:p/>" });
      const storageKey = user.workspaceId + "/templates/oakdoc/zz.docx";
      await getStorageProvider().put(storageKey, bytes);
      const oakDoc = { storageKey, sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "ZZ.docx", fileSize: bytes.byteLength, fieldTags: [], unsupportedTags: [], schemaVersion: 1 };
      const { id } = await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", content: "", contentJson: { oakDoc, oakDocPartials: [] }, createdById: user.userId } });
      await replaceWordTemplateFile(user.ctx, { templateId: id, fileName: "ZZ two.docx", bytes: await buildDocx({ body: "<w:p><w:r><w:t>ZZ</w:t></w:r></w:p>" }) });
      return id;
    },
  },
  "src/server/templates/switch/switch-template.ts": {
    kind: "template", reason: "switched_on",
    run: async (user) => {
      const { id } = await convertWordTemplate(user.ctx, await wordTemplate(user, "zz-switch.docx"));
      await switchTemplate(user.ctx, { templateId: id, stamp: (await planTemplateSwitch(user.ctx, id)).plan.stamp });
      return id;
    },
  },
  "src/server/templates/convert-word/close-older-conversion.ts": {
    kind: "template", reason: "conversion_checked",
    run: async (user) => {
      const { id } = await convertWordTemplate(user.ctx, await wordTemplate(user, "zz-older.docx"));
      const row = await db.documentTemplateVersion.findFirstOrThrow({ where: { templateId: id } });
      await db.documentTemplateVersion.update({ where: { id: row.id }, data: { details: { ...(row.details as object), converter: 2 } } });
      const { version } = (await updateTemplate(user.ctx, id, template("Corrected"))).value;
      await closeOlderConversion(user.ctx, { templateId: id, seenVersion: version });
      return id;
    },
  },
  "src/server/templates/insert-partial.ts": { kind: "partial", reason: "created", run: async (user) => (await createPartial(user.ctx, clause("zz-one", "First"))).value.id },
  "src/server/templates/update-partial.ts": {
    kind: "partial", reason: "published",
    run: async (user) => {
      const { id } = (await createPartial(user.ctx, clause("zz-two", "First"))).value;
      await updatePartial(user.ctx, id, clause("zz-two", "Second"));
      return id;
    },
  },
  "src/server/templates/word-section/convert-word-section.ts": {
    kind: "partial", reason: "converted",
    run: async (user) => {
      const bytes = await buildDocx({ body: "<w:p><w:r><w:t>ZZ</w:t></w:r></w:p>" });
      const storageKey = user.workspaceId + "/template-partials/zz/oakdoc/zz.docx";
      await getStorageProvider().put(storageKey, bytes);
      const oakDoc = { storageKey, sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "ZZ.docx", fileSize: bytes.byteLength, fieldTags: [], schemaVersion: 1 };
      const { id } = await db.templatePartial.create({ data: { workspaceId: user.workspaceId, name: "zz-word", content: "", contentJson: { oakDoc, oakDocPartials: [] }, createdById: user.userId } });
      await convertWordSection(user.ctx, { sectionId: id, seenVersion: 1 });
      return id;
    },
  },
  "src/server/templates/versions/restore-partial-version.ts": {
    kind: "partial", reason: "restored",
    run: async (user) => {
      const { id } = (await createPartial(user.ctx, clause("zz-three", "First"))).value;
      await updatePartial(user.ctx, id, clause("zz-three", "Second"));
      await restorePartialVersion(user.ctx, { partialId: id, version: 1 });
      return id;
    },
  },
};

const wordTemplate = async (user: User, fileName: string) => {
  const bytes = await buildDocx({ body: "<w:p><w:r><w:t>ZZ</w:t></w:r></w:p>" });
  const storageKey = user.workspaceId + "/templates/oakdoc/" + fileName;
  await getStorageProvider().put(storageKey, bytes);
  const oakDoc = { storageKey, sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "ZZ.docx", fileSize: bytes.byteLength, fieldTags: [], unsupportedTags: [], schemaVersion: 1 };
  return (await db.documentTemplate.create({ data: { workspaceId: user.workspaceId, name: "ZZ UX TEST Word", category: "OTHER", content: "", contentJson: { oakDoc, oakDocPartials: [] }, createdById: user.userId } })).id;
};

// These two make their template through insert-template.ts, each with a reason of its own.
const THROUGH_INSERT: Record<string, { kind: Kind; reason: string; run: (user: User) => Promise<string> }> = {
  "src/server/templates/duplicate-template.ts": { kind: "template", reason: "duplicated", run: async (user) => (await duplicateTemplate(user.ctx, await newTemplate(user))).id },
  "src/server/templates/convert-word/convert-word-template.ts": {
    kind: "template", reason: "converted",
    run: async (user) => (await convertWordTemplate(user.ctx, await wordTemplate(user, "zz-convert.docx"))).id,
  },
};

// tests/lint/template-versions-kept.test.ts reads that each writer names the call; here each one is run and its version is read back.
describe("every write of a template or a standard clause keeps its version (integration)", () => {
  let user: User;
  beforeAll(async () => {
    user = await makeVaultUser("version-writers", (["templates", "partials"] as const).flatMap((resource) => (["CREATE", "READ", "UPDATE"] as const).map((action) => [resource, action] as [string, typeof action])));
  });
  afterAll(() => deleteTestWorkspace(db, user.workspaceId));

  it("runs every writer there is", () => {
    expect(Object.keys(RUNS).sort()).toEqual(listVersionWriters().filter((file) => file.keepsVersion).map((file) => file.path).sort());
  });

  it.each(Object.entries({ ...RUNS, ...THROUGH_INSERT }))("%s", async (_path, { kind, reason, run }) => {
    const id = await run(user);
    const pick = { version: true, name: true, content: true, contentJson: true, placeholders: true } as const;
    const [now, kept] =
      kind === "template"
        ? await Promise.all([db.documentTemplate.findUniqueOrThrow({ where: { id }, select: pick }), db.documentTemplateVersion.findMany({ where: { templateId: id }, orderBy: { version: "asc" }, select: { ...pick, reason: true, savedById: true } })])
        : await Promise.all([db.templatePartial.findUniqueOrThrow({ where: { id }, select: pick }), db.templatePartialVersion.findMany({ where: { partialId: id }, orderBy: { version: "asc" }, select: { ...pick, reason: true, savedById: true } })]);
    expect(kept.map((row) => row.version)).toEqual(Array.from({ length: now.version }, (_, index) => index + 1));
    expect(kept.at(-1)).toEqual({ ...now, reason, savedById: user.userId });
  });
});
