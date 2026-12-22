import "../integration/load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { buildMigrationContext } from "../../scripts/migration/migrate/context/build-migration-context";
import { runSpecs } from "../../scripts/migration/migrate/engine/run-specs";
import type { TableSpec } from "../../scripts/migration/migrate/engine/types";
import { CRM_SPECS } from "../../scripts/migration/migrate/modules/crm/crm-specs";
import { FORMS_SPECS } from "../../scripts/migration/migrate/modules/forms/forms-specs";
import { SOURCE_CRM } from "../../scripts/migration/migrate/source-map/source-crm";
import { SOURCE_FORMS } from "../../scripts/migration/migrate/source-map/source-forms";
import { createTestWorkspace, type TestWorkspace } from "../integration/helpers/create-test-workspace";
import { deleteTestWorkspace } from "../integration/helpers/delete-test-workspace";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { fakeSourcePort } from "./fake-source-port";
holdFixtureLock();

let ws: TestWorkspace;
const stamps = { createdAt: new Date(), updatedAt: new Date() };
const pick = (specs: TableSpec[], targets: string[]): TableSpec[] => specs.filter((s) => targets.includes(s.target));

const formRows = (tenantId: string) => ({
  Form: [{ id: "zz-form", tenantId, title: "ZZ UX TEST form", slug: "zz-ux-test", status: "DRAFT", tags: [], viewsCount: 0, submissionsCount: 0, ...stamps }],
  FormOptionPreset: [{ id: "zz-list", tenantId, name: "ZZ UX TEST list", normalizedKey: "zz-ux-test-list", isProtected: false, allowCsvReplace: true, options: ["a"], optionCount: 1, ...stamps }],
  FormField: [
    { id: "zz-q-list", formId: "zz-form", tenantId, optionPresetId: "zz-list", type: "DROPDOWN", key: "primary_ssic", position: 4, isRequired: false, hideLabel: false, isReadOnly: false, layoutWidth: 100, ...stamps },
    { id: "zz-q-plain", formId: "zz-form", tenantId, optionPresetId: null, type: "SHORT_TEXT", key: "company_name", position: 1, isRequired: false, hideLabel: false, isReadOnly: false, layoutWidth: 100, ...stamps },
  ],
});

beforeAll(async () => {
  ws = await createTestWorkspace(db, "import-order");
});
afterAll(async () => {
  await deleteTestWorkspace(db, ws.workspaceId).catch(() => undefined);
});

const contextFor = (rows: Record<string, Record<string, unknown>[]>, map: typeof SOURCE_FORMS | typeof SOURCE_CRM) =>
  buildMigrationContext({ source: fakeSourcePort(map, rows), files: null, target: db, workspaceId: ws.workspaceId, sourceTenantId: "zz-tenant", dryRun: false });

describe("a first import keeps what links to a table copied later", () => {
  it("keeps a question linked to a list, at its position", async () => {
    const ctx = contextFor(formRows("zz-tenant"), SOURCE_FORMS);
    const result = await runSpecs(ctx, "forms", pick(FORMS_SPECS, ["Form", "FormOptionPreset", "FormField"]));
    expect(result.tables.FormField).toMatchObject({ read: 2, written: 2, skipped: 0 });
    const linked = await db.formField.findFirstOrThrow({ where: { workspaceId: ws.workspaceId, key: "primary_ssic" } });
    expect(linked.optionPresetId).not.toBeNull();
    expect(linked.position).toBe(4);
  });

  it("keeps a note on a contact", async () => {
    const rows = {
      Contact: [{ id: "zz-contact", tenantId: "zz-tenant", contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Mei Ling Tan", isActive: true, ...stamps }],
      NoteTab: [{ id: "zz-note", title: "General", content: "Made-up", order: 0, contactId: "zz-contact", companyId: null, ...stamps }],
    };
    const result = await runSpecs(contextFor(rows, SOURCE_CRM), "crm", pick(CRM_SPECS, ["Contact", "NoteTab"]));
    expect(result.tables.NoteTab).toMatchObject({ read: 1, written: 1, skipped: 0 });
  });

  it("says so when a question loses its list, with a warning that names the table", async () => {
    const rows = formRows("zz-tenant");
    rows.FormOptionPreset = [];
    rows.FormField = rows.FormField.map((f) => (f.optionPresetId === null ? f : { ...f, optionPresetId: "zz-list-never-copied" }));
    const ctx = contextFor(rows, SOURCE_FORMS);
    const result = await runSpecs(ctx, "forms", pick(FORMS_SPECS, ["Form", "FormOptionPreset", "FormField"]));
    expect(result.tables.FormField.reasons).toEqual({ "parent FormOptionPreset was not migrated": 1 });
    expect(result.warnings).toEqual([{ module: "forms", table: "FormField", sourceId: "zz-q-list", message: "parent FormOptionPreset was not migrated" }]);
  });

  it("stays quiet about a row of another workspace of the backup", async () => {
    const rows = formRows("zz-tenant");
    rows.FormField = rows.FormField.map((f) => ({ ...f, formId: "zz-form-elsewhere", optionPresetId: f.optionPresetId === null ? null : "zz-list-elsewhere" }));
    const result = await runSpecs(contextFor(rows, SOURCE_FORMS), "forms", pick(FORMS_SPECS, ["Form", "FormOptionPreset", "FormField"]));
    expect(result.warnings).toEqual([]);
    expect(result.tables.FormField.skipped).toBe(2);
  });
});
