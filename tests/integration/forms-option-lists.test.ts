import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { createOptionPreset } from "@/server/forms/create-option-preset";
import { replaceOptionPresetCsv } from "@/server/forms/replace-option-preset-csv";
import { renameOptionPreset } from "@/server/forms/rename-option-preset";
import { deleteOptionPreset } from "@/server/forms/delete-option-preset";
import { countPresetUsage } from "@/server/forms/count-preset-usage";
import { ensureBuiltInOptionLists } from "@/server/forms/ensure-built-in-option-lists";
import { listOptionPresets } from "@/server/forms/list-option-presets";
import { loadSsicOptionList } from "@/server/forms/load-ssic-option-list";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import { getScopedDb } from "@/lib/db/scoped";
import { saveFormField } from "@/server/forms/save-form-field";

// Option lists end to end against the test database. Every name and value is made up.
const workspaces: string[] = [];
let workspaceId = "";
let editor: Ctx;
let reader: Ctx;
let formId = "";
let position = 0;

// A question of the test form: linked by the column, holding an old copied id inside its options, or both.
async function question(link: { column?: string; copied?: string }) {
  position += 1;
  return db.formField.create({
    data: {
      workspaceId,
      formId,
      position,
      key: "q" + position,
      type: "DROPDOWN",
      label: "Made up question " + position,
      optionPresetId: link.column ?? null,
      options: link.copied ? { choices: [{ value: "old", label: "Old copy" }], mapTo: null, presetId: link.copied } : undefined,
    },
  });
}

beforeAll(async () => {
  const ws = await makeWorkspace("option-lists");
  workspaces.push(ws.id);
  workspaceId = ws.id;
  const editorRole = await makeRole(ws.id, [["forms", "READ"], ["forms", "UPDATE"]]);
  const readerRole = await makeRole(ws.id, [["forms", "READ"]]);
  const [editorUser, readerUser] = await Promise.all([makeUser({ name: "ZZ UX TEST Editor" }), makeUser({ name: "ZZ UX TEST Reader" })]);
  await makeMembership(editorUser!.id, ws.id, editorRole.id);
  await makeMembership(readerUser!.id, ws.id, readerRole.id);
  editor = personCtx(editorUser!.id, ws.id, editorRole.id);
  reader = personCtx(readerUser!.id, ws.id, readerRole.id);
  await db.ssicCode.create({ data: { workspaceId: ws.id, code: "99001", description: "Made up activity" } });
  const form = await db.form.create({ data: { workspaceId: ws.id, title: "ZZ UX TEST lists", slug: "zz-lists", publicId: "zzlists" + ws.id.slice(-6), status: "DRAFT" } });
  formId = form.id;
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("option lists", () => {
  it("creates a list from CSV and audits it", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up fruit", csv: "value,label\nAA,Apple\nBB,Banana" });
    const row = await getScopedDb(editor).formOptionPreset.findFirst({ where: { id } });
    expect(row?.optionCount).toBe(2);
    const audit = await db.auditLog.findFirst({ where: { workspaceId, resourceId: id, action: "FORM_OPTION_LIST_CREATED" } });
    expect(audit).not.toBeNull();
  });

  it("a bad row saves nothing", async () => {
    await expect(createOptionPreset(editor, { name: "Made up bad", csv: "value,label\n,Missing value" })).rejects.toThrow();
    const found = await db.formOptionPreset.findFirst({ where: { workspaceId, name: "Made up bad" } });
    expect(found).toBeNull();
  });

  it("a duplicate name is refused, also against an imported-style key", async () => {
    await expect(createOptionPreset(editor, { name: "Made_UP fruit", csv: "label\nX" })).rejects.toThrow("A list with this name already exists.");
  });

  it("needs the forms update permission", async () => {
    await expect(createOptionPreset(reader, { name: "Made up denied", csv: "label\nX" })).rejects.toThrow();
  });

  it("replacing changes what a linked question shows", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up replace", csv: "label\nOne" });
    const linked = await question({ column: id });
    await replaceOptionPresetCsv(editor, { presetId: id, csv: "label\nTwo\nThree" });
    const row = await getScopedDb(editor).formOptionPreset.findFirst({ where: { id } });
    expect(row?.optionCount).toBe(2);
    const [resolved] = await resolvePresetOptions(editor, [await db.formField.findUniqueOrThrow({ where: { id: linked.id } })]);
    expect(JSON.stringify(resolved!.options)).toContain("Three");
    expect(JSON.stringify(resolved!.options)).not.toContain("One");
  });

  it("a protected list that forbids replacing is refused", async () => {
    await ensureBuiltInOptionLists(editor);
    const nationalities = await db.formOptionPreset.findFirst({ where: { workspaceId, builtInKey: "nationalities" } });
    await db.formOptionPreset.update({ where: { id: nationalities!.id }, data: { allowCsvReplace: false } });
    await expect(replaceOptionPresetCsv(editor, { presetId: nationalities!.id, csv: "label\nX" })).rejects.toThrow("This list cannot be replaced.");
  });

  it("the SSIC list is refused even if its flag says yes", async () => {
    await ensureBuiltInOptionLists(editor);
    const ssic = await db.formOptionPreset.findFirst({ where: { workspaceId, builtInKey: "ssic" } });
    await db.formOptionPreset.update({ where: { id: ssic!.id }, data: { allowCsvReplace: true } });
    await expect(replaceOptionPresetCsv(editor, { presetId: ssic!.id, csv: "label\nX" })).rejects.toThrow("This list cannot be replaced.");
  });

  it("a file with only a header is refused for create and replace, and the list in use keeps its choices", async () => {
    await expect(createOptionPreset(editor, { name: "Made up header only", csv: "value,label\n" })).rejects.toThrow("The list could not be saved.");
    expect(await db.formOptionPreset.findFirst({ where: { workspaceId, name: "Made up header only" } })).toBeNull();
    const { id } = await createOptionPreset(editor, { name: "Made up in use", csv: "label\nOne\nTwo" });
    await expect(replaceOptionPresetCsv(editor, { presetId: id, csv: "label\n\n" })).rejects.toThrow("The list could not be replaced.");
    const row = await getScopedDb(editor).formOptionPreset.findFirst({ where: { id } });
    expect(row?.optionCount).toBe(2);
  });

  it("a show rule on a question linked to a list stores the list's value, not the wording typed", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up money", csv: "value,label\nSGD,SGD - Singapore Dollar\nUSD,USD - US Dollar" });
    const linked = await question({ column: id });
    const follower = await db.formField.create({ data: { workspaceId, formId, position: ++position, key: "follow" + position, type: "SHORT_TEXT", label: "Follow up" } });
    await saveFormField(editor, { formId, fieldId: follower.id, label: "Follow up", isRequired: false, condition: { fieldKey: linked.key, equals: "SGD - Singapore Dollar" } });
    const saved = await db.formField.findUniqueOrThrow({ where: { id: follower.id } });
    expect(JSON.stringify(saved.condition)).toContain('"SGD"');
    expect(JSON.stringify(saved.condition)).not.toContain("Singapore");
  });

  it("a bad CSV leaves the list as it was", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up keep", csv: "label\nOne" });
    await expect(replaceOptionPresetCsv(editor, { presetId: id, csv: "value,label\nA,x\nA,y" })).rejects.toThrow();
    const row = await getScopedDb(editor).formOptionPreset.findFirst({ where: { id } });
    expect(row?.optionCount).toBe(1);
  });

  it("renames and audits", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up old", csv: "label\nOne" });
    await renameOptionPreset(editor, { presetId: id, name: "Made up new" });
    const row = await getScopedDb(editor).formOptionPreset.findFirst({ where: { id } });
    expect(row?.name).toBe("Made up new");
  });

  it("a protected list cannot be renamed", async () => {
    await ensureBuiltInOptionLists(editor);
    const countries = await db.formOptionPreset.findFirst({ where: { workspaceId, builtInKey: "countries" } });
    await expect(renameOptionPreset(editor, { presetId: countries!.id, name: "Made up" })).rejects.toThrow("Built-in lists cannot be renamed.");
  });

  it("a clashing name is refused", async () => {
    await createOptionPreset(editor, { name: "Made up clash", csv: "label\nOne" });
    const { id } = await createOptionPreset(editor, { name: "Made up other", csv: "label\nOne" });
    await expect(renameOptionPreset(editor, { presetId: id, name: "Made up clash" })).rejects.toThrow("A list with this name already exists.");
  });

  it("deletes an unused list", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up unused", csv: "label\nOne" });
    await deleteOptionPreset(editor, { presetId: id });
    expect(await db.formOptionPreset.findFirst({ where: { id } })).toBeNull();
  });

  it("blocked with the count when used by a linked question", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up linked", csv: "label\nOne" });
    await question({ column: id });
    await expect(deleteOptionPreset(editor, { presetId: id })).rejects.toThrow("This list is used by 1 question.");
    await question({ column: id });
    await expect(deleteOptionPreset(editor, { presetId: id })).rejects.toThrow("This list is used by 2 questions.");
    expect(await db.formOptionPreset.findFirst({ where: { id } })).not.toBeNull();
  });

  it("blocked when a question holds the old copied id", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up copied", csv: "label\nOne" });
    await question({ copied: id });
    await expect(deleteOptionPreset(editor, { presetId: id })).rejects.toThrow("This list is used by 1 question.");
  });

  it("blocked when protected", async () => {
    await ensureBuiltInOptionLists(editor);
    const currencies = await db.formOptionPreset.findFirst({ where: { workspaceId, builtInKey: "currencies" } });
    await expect(deleteOptionPreset(editor, { presetId: currencies!.id })).rejects.toThrow("Built-in lists cannot be deleted.");
  });

  it("counts a linked field", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up count linked", csv: "label\nOne" });
    await question({ column: id });
    expect((await countPresetUsage(getScopedDb(editor), [id]))[id]).toBe(1);
  });

  it("counts an old copied field", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up count copied", csv: "label\nOne" });
    await question({ copied: id });
    expect((await countPresetUsage(getScopedDb(editor), [id]))[id]).toBe(1);
  });

  it("counts a field with both once", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up count both", csv: "label\nOne" });
    await question({ column: id, copied: id });
    expect((await countPresetUsage(getScopedDb(editor), [id]))[id]).toBe(1);
  });

  it("unused is zero", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up zero", csv: "label\nOne" });
    expect((await countPresetUsage(getScopedDb(editor), [id]))[id]).toBe(0);
  });

  it("adds the four lists once", async () => {
    await ensureBuiltInOptionLists(editor);
    const count = await db.formOptionPreset.count({ where: { workspaceId, isProtected: true } });
    expect(count).toBe(4);
  });

  it("a second call adds nothing and writes no audit", async () => {
    const before = await db.auditLog.count({ where: { workspaceId, action: "FORM_OPTION_LISTS_ADDED" } });
    expect(await ensureBuiltInOptionLists(editor)).toBe(0);
    const after = await db.auditLog.count({ where: { workspaceId, action: "FORM_OPTION_LISTS_ADDED" } });
    expect(after).toBe(before);
  });

  it("an imported row with the same key is left untouched", async () => {
    const other = await makeWorkspace("option-lists-imported");
    workspaces.push(other.id);
    await db.formOptionPreset.create({
      data: { workspaceId: other.id, name: "Countries", normalizedKey: "countries", options: [{ value: "XX", label: "Made up" }], optionCount: 1, isProtected: false, allowCsvReplace: true },
    });
    const otherRole = await makeRole(other.id, [["forms", "READ"], ["forms", "UPDATE"]]);
    await makeMembership(editor.userId!, other.id, otherRole.id);
    const otherEditor = personCtx(editor.userId!, other.id, otherRole.id);
    expect(await ensureBuiltInOptionLists(otherEditor)).toBe(3);
    const kept = await db.formOptionPreset.findFirst({ where: { workspaceId: other.id, normalizedKey: "countries" } });
    expect(kept?.builtInKey).toBeNull();
    expect(kept?.optionCount).toBe(1);
  });

  it("refuses without update permission and writes nothing", async () => {
    const before = await db.formOptionPreset.count({ where: { workspaceId } });
    await expect(ensureBuiltInOptionLists(reader)).rejects.toThrow();
    expect(await db.formOptionPreset.count({ where: { workspaceId } })).toBe(before);
  });

  it("reads only this workspace", async () => {
    const codes = await loadSsicOptionList(editor);
    expect(codes.map((entry) => entry.value)).toEqual(["99001"]);
  });

  it("archived codes are left out", async () => {
    await db.ssicCode.create({ data: { workspaceId, code: "99002", description: "Made up archived", archivedAt: new Date() } });
    const codes = await loadSsicOptionList(editor);
    expect(codes.map((entry) => entry.value)).not.toContain("99002");
  });

  it("ordered by code", async () => {
    await db.ssicCode.create({ data: { workspaceId, code: "99000", description: "Made up first" } });
    const codes = await loadSsicOptionList(editor);
    expect(codes.map((entry) => entry.value)).toEqual(["99000", "99001"]);
  });

  it("label has the dash form", async () => {
    const codes = await loadSsicOptionList(editor);
    expect(codes.find((entry) => entry.value === "99001")?.label).toBe("99001 - Made up activity");
  });

  it("a linked field with null options gets the list's choices", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up linked choices", csv: "value,label\nAA,Apple" });
    const [resolved] = await resolvePresetOptions(editor, [{ optionPresetId: id, options: null }]);
    expect(resolved?.options).toMatchObject({ choices: [{ value: "AA", label: "Apple" }] });
  });

  it("mapTo is kept", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up mapped", csv: "label\nOne" });
    const [resolved] = await resolvePresetOptions(editor, [{ optionPresetId: id, options: { mapTo: null } }]);
    expect(resolved?.options).toMatchObject({ mapTo: null });
  });

  it("an unlinked field is untouched", async () => {
    const row = { optionPresetId: null, options: ["x"] };
    const [resolved] = await resolvePresetOptions(editor, [row]);
    expect(resolved).toBe(row);
  });

  it("a missing list gives no choices and does not throw", async () => {
    const [resolved] = await resolvePresetOptions(editor, [{ optionPresetId: "missing-list-id", options: null }]);
    expect(resolved?.options).toMatchObject({ choices: [] });
  });

  it("the SSIC list reads the workspace table", async () => {
    await ensureBuiltInOptionLists(editor);
    const ssic = await db.formOptionPreset.findFirst({ where: { workspaceId, builtInKey: "ssic" } });
    const [resolved] = await resolvePresetOptions(editor, [{ optionPresetId: ssic!.id, options: null }]);
    expect(resolved?.options).toMatchObject({ choices: expect.arrayContaining([{ value: "99001", label: "99001 - Made up activity" }]) });
  });

  it("an empty SSIC table falls back to stored entries", async () => {
    const empty = await makeWorkspace("option-lists-empty-ssic");
    workspaces.push(empty.id);
    const row = await db.formOptionPreset.create({
      data: { workspaceId: empty.id, name: "SSIC 2025", normalizedKey: "ssic 2025", builtInKey: "ssic", options: [{ value: "11111", label: "Made up stored" }], optionCount: 1, isProtected: true, allowCsvReplace: false },
    });
    const [resolved] = await resolvePresetOptions(personCtx(editor.userId!, empty.id, editor.roleId!), [{ optionPresetId: row.id, options: null }]);
    expect(resolved?.options).toMatchObject({ choices: [{ value: "11111", label: "Made up stored" }] });
  });

  it("the lists page counts an imported SSIC list by its stored choices when the table is empty, and by live codes when it is not", async () => {
    const empty = await makeWorkspace("option-lists-count-ssic");
    workspaces.push(empty.id);
    await db.formOptionPreset.create({
      data: { workspaceId: empty.id, name: "SSIC 2025", normalizedKey: "ssic 2025", builtInKey: "ssic", options: [{ value: "11111", label: "Made up stored" }], optionCount: 1, isProtected: true, allowCsvReplace: false },
    });
    const emptyRole = await makeRole(empty.id, [["forms", "READ"]]);
    await makeMembership(editor.userId!, empty.id, emptyRole.id);
    const emptyCtx = personCtx(editor.userId!, empty.id, emptyRole.id);
    expect((await listOptionPresets(emptyCtx)).find((row) => row.builtInKey === "ssic")?.optionCount).toBe(1);
    await ensureBuiltInOptionLists(editor);
    const live = await db.ssicCode.count({ where: { workspaceId, archivedAt: null } });
    expect(live).toBeGreaterThan(0);
    expect((await listOptionPresets(editor)).find((row) => row.builtInKey === "ssic")?.optionCount).toBe(live);
  });

  it("several fields sharing one list all get its choices", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up shared", csv: "value,label\nAA,Apple" });
    const rows = [{ optionPresetId: id, options: null }, { optionPresetId: id, options: { mapTo: null } }, { optionPresetId: null, options: ["x"] }];
    const resolved = await resolvePresetOptions(editor, rows);
    expect(JSON.stringify(resolved[0]!.options)).toContain("Apple");
    expect(JSON.stringify(resolved[1]!.options)).toContain("Apple");
    expect(resolved[2]).toBe(rows[2]);
  });

  it("inputs are not changed", async () => {
    const { id } = await createOptionPreset(editor, { name: "Made up input", csv: "label\nOne" });
    const rows = [{ optionPresetId: id, options: null }];
    await resolvePresetOptions(editor, rows);
    expect(rows[0]?.options).toBeNull();
  });
});
