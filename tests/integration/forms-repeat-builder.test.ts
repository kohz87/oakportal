import "./load-test-env";
import type { PermissionAction } from "@/generated/prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { addRepeatSection } from "@/server/forms/add-repeat-section";
import { saveFormField } from "@/server/forms/save-form-field";
import { removeFormField } from "@/server/forms/remove-form-field";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { removeRepeatSection } from "@/server/forms/remove-repeat-section";
import { saveRepeatSection } from "@/server/forms/save-repeat-section";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let workspaceId: string;
let ctx: Ctx;
let readerCtx: Ctx;
let counter = 0;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-repeat-builder");
  const role = await makeRole(ws.id, GRANTS);
  const reader = await makeRole(ws.id, [["forms", "READ"]]);
  const user = await makeUser({ name: "Ann Made Up" });
  await makeMembership(user.id, ws.id, role.id);
  const other = await makeUser({ name: "Bo Made Up" });
  await makeMembership(other.id, ws.id, reader.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
  readerCtx = personCtx(other.id, ws.id, reader.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// A form with one ordinary question, so a section can be added after it.
async function formWithQuestion() {
  counter += 1;
  const form = await db.form.create({
    data: { workspaceId, title: "Made-up onboarding " + counter, slug: "repeat-builder-" + counter, publicId: "rb-" + counter + "-" + Date.now() },
  });
  await db.formField.create({ data: { workspaceId, formId: form.id, type: "SHORT_TEXT", key: "company", label: "Company", position: 1, options: {} } });
  return form;
}

async function rowsOf(formId: string) {
  return db.formField.findMany({ where: { formId }, orderBy: { position: "asc" } });
}

const settingsFor = (fieldId: string, formId: string, over: Record<string, unknown> = {}) => ({
  formId,
  fieldId,
  title: "Directors",
  addLabel: "",
  itemLabel: "",
  minItems: 1,
  maxItems: null,
  totalFieldKey: "",
  totalLabel: "",
  totalSuffix: "",
  totalTarget: null,
  ...over,
});

describe("repeating section builder services", () => {
  it("adds a start, one sample question and an end marker in order", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const rows = await rowsOf(form.id);
    expect(rows.map((row) => row.inputType ?? row.type)).toEqual(["SHORT_TEXT", "repeat_start", "SHORT_TEXT", "repeat_end"]);
    expect(readRepeatSections(rows)).toHaveLength(1);
  });

  it("makes _2 keys for a second section", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    await addRepeatSection(ctx, { formId: form.id });
    const keys = (await rowsOf(form.id)).map((row) => row.key);
    expect(keys).toContain("repeating_section_2");
    expect(keys).toContain("name_2");
  });

  it("keeps the other validation keys when settings are saved", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    await db.formField.update({ where: { id: start.id }, data: { validation: { repeatMinItems: 1, repeatCompactCards: true } } });
    await saveRepeatSection(ctx, settingsFor(start.id, form.id, { maxItems: 4, itemLabel: "Director", addLabel: "Add a director" }));
    const saved = (await rowsOf(form.id)).find((row) => row.id === start.id)!;
    expect(saved.label).toBe("Directors");
    expect(saved.validation).toMatchObject({ repeatCompactCards: true, repeatMaxItems: 4, repeatItemLabel: "Director" });
  });

  it("refuses a most below the fewest and writes nothing", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    await expect(saveRepeatSection(ctx, settingsFor(start.id, form.id, { minItems: 3, maxItems: 2, title: "Changed" }))).rejects.toBeInstanceOf(ValidationError);
    const unchanged = (await rowsOf(form.id)).find((row) => row.id === start.id)!;
    expect(unchanged.label).toBe("Repeating section 1");
  });

  it("accepts labels up to 80 characters, refuses a total target of 0, and keeps a saved total question the picker does not list", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    const long = "L".repeat(80);
    await saveRepeatSection(ctx, settingsFor(start.id, form.id, { addLabel: long, itemLabel: long, totalFieldKey: "name_1", totalLabel: long, totalTarget: 100 }));
    expect((await rowsOf(form.id)).find((row) => row.id === start.id)!.validation).toMatchObject({ repeatAddLabel: long, repeatItemLabel: long, repeatTotalLabel: long });
    await expect(saveRepeatSection(ctx, settingsFor(start.id, form.id, { totalFieldKey: "name_1", totalTarget: 0 }))).rejects.toBeInstanceOf(ValidationError);
    // An imported total question that is not in the section's list stays when the section is saved with it unchanged.
    await db.formField.update({ where: { id: start.id }, data: { validation: { repeatMinItems: 1, repeatTotalFieldKey: "imported_total" } } });
    await saveRepeatSection(ctx, settingsFor(start.id, form.id, { totalFieldKey: "imported_total" }));
    expect((await rowsOf(form.id)).find((row) => row.id === start.id)!.validation).toMatchObject({ repeatTotalFieldKey: "imported_total" });
  });

  it("lets a start marker's show or hide rule that points at a missing question be cleared with the question save", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    await db.formField.update({ where: { id: start.id }, data: { condition: { fieldKey: "gone", equals: "Yes" } } });
    await saveFormField(ctx, { formId: form.id, fieldId: start.id, label: "Directors", isRequired: false, condition: null });
    expect((await rowsOf(form.id)).find((row) => row.id === start.id)!.condition).toBeNull();
  });

  it("removes the pair and keeps the question in place", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    await removeRepeatSection(ctx, { formId: form.id, fieldId: start.id });
    const rows = await rowsOf(form.id);
    expect(rows.map((row) => row.key)).toEqual(["company", "name_1"]);
    expect(rows.map((row) => row.position)).toEqual([1, 2]);
  });

  it("refuses a user without forms update and writes nothing", async () => {
    const form = await formWithQuestion();
    await expect(addRepeatSection(readerCtx, { formId: form.id })).rejects.toBeInstanceOf(PermissionError);
    expect(await rowsOf(form.id)).toHaveLength(1);
  });

  it("refuses a user without forms update for save and remove too", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    await expect(saveRepeatSection(readerCtx, settingsFor(start.id, form.id, { title: "Changed" }))).rejects.toBeInstanceOf(PermissionError);
    await expect(removeRepeatSection(readerCtx, { formId: form.id, fieldId: start.id })).rejects.toBeInstanceOf(PermissionError);
    expect(await rowsOf(form.id)).toHaveLength(4);
  });

  it("writes an audit row for adding, saving and removing", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const start = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_start")!;
    await saveRepeatSection(ctx, settingsFor(start.id, form.id));
    await removeRepeatSection(ctx, { formId: form.id, fieldId: start.id });
    const rows = await db.auditLog.findMany({ where: { workspaceId, resourceId: form.id }, select: { action: true } });
    expect(rows.map((row) => row.action)).toEqual(expect.arrayContaining(["FORM_FIELD_ADDED", "FORM_FIELD_UPDATED", "FORM_FIELD_REMOVED"]));
  });

  it("removes the whole section when either marker is removed as an ordinary question, and a lone marker on its own", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const end = (await rowsOf(form.id)).find((row) => row.inputType === "repeat_end")!;
    await removeFormField(ctx, { formId: form.id, fieldId: end.id });
    expect((await rowsOf(form.id)).map((row) => row.key)).toEqual(["company", "name_1"]);
    await db.formField.create({ data: { workspaceId, formId: form.id, type: "PAGE_BREAK", key: "stray_end", label: "Stray", inputType: "repeat_end", position: 3, options: {} } });
    const stray = (await rowsOf(form.id)).find((row) => row.key === "stray_end")!;
    await removeFormField(ctx, { formId: form.id, fieldId: stray.id });
    expect((await rowsOf(form.id)).map((row) => row.key)).toEqual(["company", "name_1"]);
  });
});

describe("repeating section moves", () => {
  const orderOf = async (formId: string) => (await rowsOf(formId)).map((row) => row.id);
  const swap = (ids: string[], a: number, b: number) => {
    const next = [...ids];
    [next[a], next[b]] = [next[b]!, next[a]!];
    return next;
  };

  it("lets a question cross a marker (in and out of the section) in one step", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const ids = await orderOf(form.id); // company, start, name_1, end
    await reorderFormFields(ctx, { formId: form.id, fieldIds: swap(ids, 0, 1) });
    const rows = await rowsOf(form.id);
    expect(readRepeatSections(rows)[0]!.fields.map((field) => field.key)).toEqual(["company", "name_1"]);
  });

  it("refuses a move that puts the end above its start, and writes nothing", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const ids = await orderOf(form.id);
    await expect(reorderFormFields(ctx, { formId: form.id, fieldIds: swap(ids, 1, 3) })).rejects.toThrow("A repeating section needs its start above its end");
    expect(await orderOf(form.id)).toEqual(ids);
  });

  it("refuses to move an upload into a section, but lets an odd imported form be reordered", async () => {
    const form = await formWithQuestion();
    await addRepeatSection(ctx, { formId: form.id });
    const upload = await db.formField.create({ data: { workspaceId, formId: form.id, type: "FILE_UPLOAD", key: "passport", label: "Passport", position: 5, options: {} } });
    const ids = await orderOf(form.id); // company, start, name_1, end, passport
    const inside = [ids[0]!, ids[1]!, upload.id, ids[2]!, ids[3]!];
    await expect(reorderFormFields(ctx, { formId: form.id, fieldIds: inside })).rejects.toThrow("cannot go inside a repeating section");
    // An imported form that already has a start with no end can still be reordered (no new problem).
    const odd = await formWithQuestion();
    await db.formField.create({ data: { workspaceId, formId: odd.id, type: "PAGE_BREAK", key: "open", label: "Open", inputType: "repeat_start", position: 2, options: {} } });
    const oddIds = await orderOf(odd.id);
    await expect(reorderFormFields(ctx, { formId: odd.id, fieldIds: [oddIds[1]!, oddIds[0]!] })).resolves.toBeUndefined();
  });
});
