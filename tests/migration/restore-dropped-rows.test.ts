import "../integration/load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { restoreDroppedFormat } from "../../scripts/migration/repair/lib/restore-dropped-format";
import { restoreDroppedRun } from "../../scripts/migration/repair/lib/restore-dropped-run";
import { SOURCE_CRM } from "../../scripts/migration/migrate/source-map/source-crm";
import { SOURCE_FORMS } from "../../scripts/migration/migrate/source-map/source-forms";
import { createTestWorkspace, type TestWorkspace } from "../integration/helpers/create-test-workspace";
import { deleteTestWorkspace } from "../integration/helpers/delete-test-workspace";
import { makeRecordContact } from "../integration/helpers/make-record-contact";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { fakeSourcePort } from "./fake-source-port";
holdFixtureLock();

let ws: TestWorkspace;
let slug = "";
let other: TestWorkspace;
let formId = "";
let presetId = "";
let contactId = "";
let source: ReturnType<typeof fakeSourcePort>;

const base = { type: "DROPDOWN", label: "ZZ UX TEST question", isRequired: false, hideLabel: false, isReadOnly: false, layoutWidth: 100, createdAt: new Date(), updatedAt: new Date() };
const stamps = { createdAt: new Date(), updatedAt: new Date() };
const field = (id: string, key: string, position: number, extra: Record<string, unknown> = {}) => ({ ...base, id, formId, key, position, tenantId: ws.workspaceId, ...extra });

beforeAll(async () => {
  ws = await createTestWorkspace(db, "restore");
  other = await createTestWorkspace(db, "restore-other");
  slug = (await db.workspace.findUniqueOrThrow({ where: { id: ws.workspaceId } })).slug;
  const form = await db.form.create({ data: { workspaceId: ws.workspaceId, title: "ZZ UX TEST form", slug: "zz-ux-test-" + ws.workspaceId.slice(-6), publicId: "zz-ux-" + ws.workspaceId } });
  formId = form.id;
  const preset = await db.formOptionPreset.create({ data: { workspaceId: ws.workspaceId, name: "ZZ UX TEST list", normalizedKey: "zz-ux-test-list", options: ["a", "b"], optionCount: 2 } });
  presetId = preset.id;
  contactId = (await makeRecordContact(ws.workspaceId, { name: "ZZ UX TEST Mei Ling Tan" })).id;
  // The question that survived the first import, edited since in Oakportal.
  await db.formField.create({ data: { id: "zz-f-kept", workspaceId: ws.workspaceId, formId, type: "SHORT_TEXT", key: "company_name", label: "Edited in Oakportal", position: 0 } });
  await db.noteTab.create({ data: { id: "zz-n-kept", workspaceId: ws.workspaceId, title: "Kept note", content: "Edited in Oakportal", contactId } });
  source = fakeSourcePort(
    { ...SOURCE_FORMS, ...SOURCE_CRM },
    {
      FormField: [
        field("zz-f-kept", "company_name", 0, { type: "SHORT_TEXT", label: "From the backup", optionPresetId: presetId }),
        field("zz-f-ssic", "primary_ssic", 3, { optionPresetId: presetId, isRequired: true }),
        field("zz-f-nat", "nationality", 7, { optionPresetId: presetId }),
        field("zz-f-clash", "company_name", 9, { optionPresetId: presetId }),
        field("zz-f-plain", "plain_dropdown", 11),
        { ...field("zz-f-other", "primary_ssic", 3, { optionPresetId: presetId }), formId: "zz-form-of-another-workspace" },
      ],
      NoteTab: [
        { id: "zz-n-kept", title: "From the backup", content: "x", order: 0, contactId, companyId: null, ...stamps },
        { id: "zz-n-lost", title: "Lost note", content: "Made-up note", order: 1, contactId, companyId: null, ...stamps },
        { id: "zz-n-co", title: "Company note", content: "x", order: 0, companyId: "zz-no-company", contactId: null, ...stamps },
      ],
    },
  );
});

afterAll(async () => {
  for (const w of [ws, other]) await deleteTestWorkspace(db, w.workspaceId).catch(() => undefined);
});

describe("restore the rows the first import skipped", () => {
  it("previews without writing", async () => {
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source });
    const [fields, notes] = report.tables;
    expect(fields).toMatchObject({ considered: 4, restore: 2, alreadyThere: 1, keyInUse: 1, required: 1 });
    expect(notes).toMatchObject({ considered: 2, restore: 1, alreadyThere: 1 });
    expect(report.audit).toBe("dry-run");
    expect(restoreDroppedFormat(report).join("\n")).toContain("2 would be added");
    expect(await db.formField.count({ where: { workspaceId: ws.workspaceId } })).toBe(1);
    expect(await db.noteTab.count({ where: { workspaceId: ws.workspaceId } })).toBe(1);
  });

  it("adds only the missing rows, placed after their neighbours and numbered 1, 2, 3, and leaves existing ones as they are", async () => {
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: false, source });
    expect(report.audit).toBe("written");
    const fields = await db.formField.findMany({ where: { workspaceId: ws.workspaceId }, orderBy: { position: "asc" } });
    expect(fields.map((f) => [f.id, f.key, f.position, f.optionPresetId])).toEqual([
      ["zz-f-kept", "company_name", 1, null],
      ["zz-f-ssic", "primary_ssic", 2, presetId],
      ["zz-f-nat", "nationality", 3, presetId],
    ]);
    expect(fields[0].label).toBe("Edited in Oakportal");
    expect(fields[1].isRequired).toBe(true);
    const notes = await db.noteTab.findMany({ where: { workspaceId: ws.workspaceId }, orderBy: { id: "asc" } });
    expect(notes.map((n) => [n.id, n.title, n.content])).toEqual([["zz-n-kept", "Kept note", "Edited in Oakportal"], ["zz-n-lost", "Lost note", "Made-up note"]]);
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, action: "IMPORT_ROWS_RESTORED" } });
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit[0].after)).toContain("zz-f-ssic");
    expect(JSON.stringify(audit[0].after)).not.toContain("Made-up note");
  });

  it("changes nothing when run again", async () => {
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: false, source });
    expect(report.audit).toBe("nothing-to-add");
    expect(report.tables.map((t) => t.restore)).toEqual([0, 0]);
    expect(await db.formField.count({ where: { workspaceId: ws.workspaceId } })).toBe(3);
    expect(await db.noteTab.count({ where: { workspaceId: ws.workspaceId } })).toBe(2);
    expect(await db.auditLog.count({ where: { workspaceId: ws.workspaceId, action: "IMPORT_ROWS_RESTORED" } })).toBe(1);
  });

  it("reports a question whose list is not in Oakportal instead of adding it", async () => {
    const gone = fakeSourcePort(SOURCE_FORMS, { FormField: [field("zz-f-nolist", "no_list", 20, { optionPresetId: "zz-missing-list" })] });
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: gone });
    expect(report.tables[0]).toMatchObject({ considered: 1, restore: 0, cannot: { "parent FormOptionPreset was not migrated": 1 } });
  });
});
