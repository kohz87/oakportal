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
let other: TestWorkspace;
let slug = "";
let presetId = "";
const stamp = { createdAt: new Date(), updatedAt: new Date() };

const makeForm = (id: string, title: string) =>
  db.form.create({ data: { id, workspaceId: ws.workspaceId, title, slug: id, publicId: id + ws.workspaceId, status: "PUBLISHED" } });
const q = (formId: string, id: string, key: string, position: number, extra: Record<string, unknown> = {}) => ({
  id, formId, key, position, tenantId: ws.workspaceId, type: "SHORT_TEXT", label: "ZZ UX TEST " + key, isRequired: false, hideLabel: false, isReadOnly: false, layoutWidth: 100, ...stamp, ...extra,
});
const lost = (formId: string, id: string, key: string, position: number, extra: Record<string, unknown> = {}) => q(formId, id, key, position, { type: "DROPDOWN", optionPresetId: presetId, ...extra });
const mine = (formId: string, id: string, key: string, position: number, extra: Record<string, unknown> = {}) =>
  db.formField.create({ data: { id, workspaceId: ws.workspaceId, formId, key, position, type: "SHORT_TEXT", label: "ZZ UX TEST " + key, ...extra } });
const order = async (formId: string) => (await db.formField.findMany({ where: { formId }, orderBy: { position: "asc" } })).map((f) => [f.key, f.position]);

beforeAll(async () => {
  ws = await createTestWorkspace(db, "restore-order");
  other = await createTestWorkspace(db, "restore-order-other");
  slug = (await db.workspace.findUniqueOrThrow({ where: { id: ws.workspaceId } })).slug;
  presetId = (await db.formOptionPreset.create({ data: { workspaceId: ws.workspaceId, name: "ZZ UX TEST list", normalizedKey: "zz-ux-test-order", options: ["a"], optionCount: 1 } })).id;
});
afterAll(async () => {
  for (const w of [ws, other]) await deleteTestWorkspace(db, w.workspaceId).catch(() => undefined);
});

describe("restored questions are placed by their neighbours", () => {
  it("puts them between the right neighbours on a form renumbered since the import, with no two the same", async () => {
    await makeForm("zz-o1", "ZZ UX TEST renumbered form");
    // Survivors were renumbered 1..5 after the import closed the gaps the lost questions left.
    for (const [i, [key, extra]] of (
      [["name", {}], ["uen", {}], ["pb", { type: "PAGE_BREAK" }], ["address", {}], ["sign", { type: "SIGNATURE" }]] as Array<[string, Record<string, unknown>]>
    ).entries()) await mine("zz-o1", "zz-o1-" + key, "zz-o1", i + 1, { ...extra, key, label: "Edited " + key });
    const src = fakeSourcePort(SOURCE_FORMS, {
      FormField: [
        q("zz-o1", "zz-o1-name", "name", 1), q("zz-o1", "zz-o1-uen", "uen", 2), lost("zz-o1", "zz-o1-ssic", "ssic", 3, { isRequired: true }),
        q("zz-o1", "zz-o1-pb", "pb", 4, { type: "PAGE_BREAK" }), q("zz-o1", "zz-o1-address", "address", 5), lost("zz-o1", "zz-o1-nat", "nationality", 6), q("zz-o1", "zz-o1-sign", "sign", 7, { type: "SIGNATURE" }),
      ],
    });
    await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: false, source: src });
    expect(await order("zz-o1")).toEqual([["name", 1], ["uen", 2], ["ssic", 3], ["pb", 4], ["address", 5], ["nationality", 6], ["sign", 7]]);
    const kept = await db.formField.findUniqueOrThrow({ where: { id: "zz-o1-name" } });
    expect(kept.label).toBe("Edited name");
  });

  it("puts a question first when nothing above it is left, and after the last one when it was last", async () => {
    await makeForm("zz-o2", "ZZ UX TEST ends form");
    await mine("zz-o2", "zz-o2-b", "b", 1);
    const src = fakeSourcePort(SOURCE_FORMS, { FormField: [lost("zz-o2", "zz-o2-a", "a", 1), q("zz-o2", "zz-o2-b", "b", 2), lost("zz-o2", "zz-o2-c", "c", 3)] });
    await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: false, source: src });
    expect(await order("zz-o2")).toEqual([["a", 1], ["b", 2], ["c", 3]]);
  });

  it("keeps a restored question inside its repeating section", async () => {
    await makeForm("zz-o3", "ZZ UX TEST section form");
    await mine("zz-o3", "zz-o3-s", "s", 1, { type: "PAGE_BREAK", inputType: "repeat_start" });
    await mine("zz-o3", "zz-o3-e", "e", 2, { type: "PAGE_BREAK", inputType: "repeat_end" });
    await mine("zz-o3", "zz-o3-z", "z", 3);
    const marker = (id: string, key: string, pos: number, inputType: string) => q("zz-o3", id, key, pos, { type: "PAGE_BREAK", inputType });
    const src = fakeSourcePort(SOURCE_FORMS, {
      FormField: [marker("zz-o3-s", "s", 1, "repeat_start"), lost("zz-o3", "zz-o3-in", "inside", 2), marker("zz-o3-e", "e", 3, "repeat_end"), q("zz-o3", "zz-o3-z", "z", 4)],
    });
    await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: false, source: src });
    expect(await order("zz-o3")).toEqual([["s", 1], ["inside", 2], ["e", 3], ["z", 4]]);
  });

  it("does not add a signature to a repeating section, and says so", async () => {
    await makeForm("zz-o4", "ZZ UX TEST section refused form");
    await mine("zz-o4", "zz-o4-s", "s", 1, { type: "PAGE_BREAK", inputType: "repeat_start" });
    await mine("zz-o4", "zz-o4-e", "e", 2, { type: "PAGE_BREAK", inputType: "repeat_end" });
    const marker = (id: string, key: string, pos: number, inputType: string) => q("zz-o4", id, key, pos, { type: "PAGE_BREAK", inputType });
    const src = fakeSourcePort(SOURCE_FORMS, { FormField: [marker("zz-o4-s", "s", 1, "repeat_start"), lost("zz-o4", "zz-o4-sig", "sig", 2, { type: "SIGNATURE" }), marker("zz-o4-e", "e", 3, "repeat_end")] });
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: false, source: src });
    expect(report.tables[0].refused).toMatchObject([{ key: "sig", form: "ZZ UX TEST section refused form" }]);
    expect(await order("zz-o4")).toEqual([["s", 1], ["e", 2]]);
  });

  it("reports a question whose rule reads a key renamed since, instead of adding it", async () => {
    await makeForm("zz-o5", "ZZ UX TEST rule form");
    await mine("zz-o5", "zz-o5-n", "renamed_key", 1);
    const rule = { fieldKey: "old_key", equals: "x" };
    const src = fakeSourcePort(SOURCE_FORMS, { FormField: [q("zz-o5", "zz-o5-n", "old_key", 1), lost("zz-o5", "zz-o5-r", "ruled", 2, { condition: rule })] });
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: src });
    expect(report.tables[0]).toMatchObject({ restore: 0, refused: [{ key: "ruled" }] });
    expect(restoreDroppedFormat(report).join("\n")).toContain('not added: "ZZ UX TEST ruled"');
  });

  it("shows the owner the form, the question and what it follows, and the forms to check; never a note's text", async () => {
    await makeForm("zz-o6", "ZZ UX TEST preview form");
    await mine("zz-o6", "zz-o6-b", "b", 1);
    await mine("zz-o6", "zz-o6-a", "a", 2);
    const contact = await makeRecordContact(ws.workspaceId, { name: "ZZ UX TEST Preview Person" });
    const src = fakeSourcePort(
      { ...SOURCE_FORMS, ...SOURCE_CRM },
      {
        // The survivors are in the opposite order to the backup.
        FormField: [q("zz-o6", "zz-o6-a", "a", 1), q("zz-o6", "zz-o6-b", "b", 2), lost("zz-o6", "zz-o6-l", "late", 3, { isRequired: true })],
        NoteTab: [{ id: "zz-o6-n", title: "ZZ UX TEST secret title", content: "ZZ UX TEST secret text", order: 0, contactId: contact.id, companyId: null, ...stamp }],
      },
    );
    const text = restoreDroppedFormat(await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: src })).join("\n");
    expect(text).toContain('would add: "ZZ UX TEST late" (late, required) on "ZZ UX TEST preview form" (published), after "ZZ UX TEST b"');
    expect(text).toContain('check the order of: "ZZ UX TEST preview form"');
    expect(text).not.toContain("secret");
  });

  // Regression: a row put on a form or contact in the recycle bin was reported as "added", and staff did not see it.
  it("reports rows added to a deleted form or contact apart", async () => {
    await makeForm("zz-o7", "ZZ UX TEST binned form");
    await db.form.update({ where: { id: "zz-o7" }, data: { deletedAt: new Date() } });
    const contact = await makeRecordContact(ws.workspaceId, { name: "ZZ UX TEST Binned Person" });
    await db.contact.update({ where: { id: contact.id }, data: { deletedAt: new Date() } });
    const src = fakeSourcePort(
      { ...SOURCE_FORMS, ...SOURCE_CRM },
      {
        FormField: [lost("zz-o7", "zz-o7-a", "a", 1)],
        NoteTab: [{ id: "zz-o7-n", title: "ZZ UX TEST secret title", content: "ZZ UX TEST secret text", order: 0, contactId: contact.id, companyId: null, ...stamp }],
      },
    );
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: src });
    expect(report.tables.map((t) => [t.restore, t.onDeleted])).toEqual([[1, 1], [1, 1]]);
    const text = restoreDroppedFormat(report).join("\n");
    expect(text).toContain("questions linked to a list: 1 in the backup, 0 would be added, 0 already there");
    expect(text).toContain("notes on a contact: 1 in the backup, 0 would be added, 0 already there");
    expect(text).toContain("1 would be added to a deleted record");
    expect(text).toContain('would add to a deleted record: "ZZ UX TEST a"');
    expect(text).not.toContain("secret");
    expect(text).not.toContain("Binned Person");
  });

  // Regression: skipped questions were only counted, so the owner could not tell which form still lacked one.
  it("names the form and key of every question it skips, and why, and nothing typed by a person", async () => {
    await makeForm("zz-o8", "ZZ UX TEST skip form");
    await mine("zz-o8", "zz-o8-taken", "taken", 1);
    const src = fakeSourcePort(SOURCE_FORMS, { FormField: [lost("zz-o8", "zz-o8-x", "taken", 2), lost("zz-o8", "zz-o8-y", "nolist", 3, { optionPresetId: "zz-missing-list" })] });
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: src });
    expect(report.tables[0].skipped).toEqual([
      { formId: "zz-o8", key: "taken", why: "the form already has a question with that key" },
      { formId: "zz-o8", key: "nolist", why: "parent FormOptionPreset was not migrated" },
    ]);
    const text = restoreDroppedFormat(report).join("\n");
    expect(text).toContain("skipped: form zz-o8, question key taken: the form already has a question with that key");
    expect(text).toContain("skipped: form zz-o8, question key nolist: parent FormOptionPreset was not migrated");
  });

  // Regression: a restored question whose options or validation name a key renamed since was added without a word.
  it("warns when an added question names a key the form no longer has", async () => {
    await makeForm("zz-o9", "ZZ UX TEST renamed key form");
    await mine("zz-o9", "zz-o9-new", "new_name", 1);
    await mine("zz-o9", "zz-o9-same", "same_name", 2);
    const src = fakeSourcePort(SOURCE_FORMS, {
      FormField: [
        q("zz-o9", "zz-o9-new", "old_name", 1),
        q("zz-o9", "zz-o9-same", "same_name", 2),
        lost("zz-o9", "zz-o9-v", "by_validation", 3, { validation: { optionsFromRepeatFieldKey: "old_name" } }),
        lost("zz-o9", "zz-o9-o", "by_option", 4, { options: [{ value: "x", label: "X", condition: { fieldKey: "old_name", equals: "y" } }] }),
        lost("zz-o9", "zz-o9-f", "fine", 5, { validation: { optionsFromRepeatFieldKey: "same_name" } }),
      ],
    });
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: src });
    expect(report.tables[0].restore).toBe(3);
    expect(report.tables[0].renamed).toEqual([
      { formId: "zz-o9", key: "by_validation", missing: "old_name" },
      { formId: "zz-o9", key: "by_option", missing: "old_name" },
    ]);
    expect(restoreDroppedFormat(report).join("\n")).toContain("check: form zz-o9, question key by_option names the key old_name, which is not on the form");
  });

  it("counts rows of this workspace whose form or contact is gone, and not another workspace's", async () => {
    const src = fakeSourcePort(
      { ...SOURCE_FORMS, ...SOURCE_CRM },
      {
        Form: [
          { id: "zz-gone-form", tenantId: ws.workspaceId, title: "x", slug: "x", publicId: "zz-gone-p", status: "DRAFT", ...stamp },
          { id: "zz-other-form", tenantId: other.workspaceId, title: "y", slug: "y", publicId: "zz-other-p", status: "DRAFT", ...stamp },
        ],
        FormField: [lost("zz-gone-form", "zz-g1", "g1", 1), lost("zz-other-form", "zz-g2", "g2", 1, { tenantId: other.workspaceId })],
        Contact: [{ id: "zz-gone-contact", tenantId: ws.workspaceId, name: "ZZ UX TEST Gone", ...stamp }, { id: "zz-other-contact", tenantId: other.workspaceId, name: "ZZ UX TEST Other", ...stamp }],
        NoteTab: [
          { id: "zz-gn1", title: "t", content: "c", order: 0, contactId: "zz-gone-contact", companyId: null, ...stamp },
          { id: "zz-gn2", title: "t", content: "c", order: 0, contactId: "zz-other-contact", companyId: null, ...stamp },
        ],
      },
    );
    const report = await restoreDroppedRun(db, { workspaceSlug: slug, dryRun: true, source: src });
    expect(report.tables.map((t) => t.missingParent)).toEqual([1, 1]);
    expect(restoreDroppedFormat(report).join("\n")).toContain("is no longer in Oakportal");
  });
});
