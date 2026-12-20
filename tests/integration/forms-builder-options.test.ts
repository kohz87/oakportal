import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { saveFormField } from "@/server/forms/save-form-field";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The builder's option rows and choice settings, saved through saveFormField against the test database. All made up.
let workspaceId = "";
let formId = "";
let ctx: Ctx;
let position = 0;

beforeAll(async () => {
  const ws = await makeWorkspace("builder-options");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, [["forms", "READ"], ["forms", "UPDATE"]]);
  const user = await makeUser({ name: "ZZ UX TEST Builder" });
  await makeMembership(user!.id, ws.id, role.id);
  ctx = personCtx(user!.id, ws.id, role.id);
  formId = (await db.form.create({ data: { workspaceId, title: "ZZ UX TEST builder", slug: "zz-builder-options", publicId: "zzbo" + ws.id.slice(-8), status: "DRAFT" } })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

async function question(type: "SINGLE_CHOICE" | "MULTIPLE_CHOICE" | "DROPDOWN", options: unknown, extra: Record<string, unknown> = {}) {
  position += 1;
  return db.formField.create({ data: { workspaceId, formId, position, key: "q" + position, type, label: "Question " + position, options: options as never, ...extra } as never });
}
const row = (over: Record<string, unknown>) => ({
  origin: null, originValue: null, label: "", defaultSelected: false, requiredSelected: false, allowTextInput: false, textInputLabel: null,
  tooltipText: null, bodyHtml: null, childSelectionMode: "multiple", children: [], ...over,
});
const save = (fieldId: string, extra: Record<string, unknown>) => saveFormField(ctx, { formId, fieldId, label: "Question", isRequired: false, ...extra });
const stored = (id: string) => db.formField.findUniqueOrThrow({ where: { id } });

describe("the option rows save", () => {
  it("rewording keeps the stored value, and the rule and unknown keys of the choice survive", async () => {
    const rule = { fieldKey: "q1", operator: "equals", value: "x" };
    const field = await question("DROPDOWN", [{ value: "CODE_A", label: "Alpha", condition: rule, mystery: 7 }, "Beta"]);
    await save(field.id, { options: [row({ origin: 0, label: "Alpha reworded" }), row({ origin: 1, label: "Beta" })] });
    const [first, second] = (await stored(field.id)).options as Record<string, unknown>[];
    expect(first).toMatchObject({ value: "CODE_A", label: "Alpha reworded", condition: rule, mystery: 7 });
    expect(second).toBe("Beta");
  });

  it("writes the flags with Oakcloud's key names and removes a flag that is switched off", async () => {
    const field = await question("MULTIPLE_CHOICE", [{ value: "a", label: "A", defaultSelected: true }, "B", "C"]);
    await save(field.id, {
      options: [
        row({ origin: 0, label: "A" }),
        row({ origin: 1, label: "B", requiredSelected: true, allowTextInput: true, textInputLabel: "Tell us", tooltipText: "Made up tip", bodyHtml: "<p>Made up detail</p>" }),
        row({ origin: 2, label: "C", childSelectionMode: "single", children: [row({ label: "C one", defaultSelected: true }), row({ label: "C two" })] }),
      ],
    });
    const [a, b, c] = (await stored(field.id)).options as Record<string, unknown>[];
    expect(a).not.toHaveProperty("defaultSelected");
    expect(b).toMatchObject({ value: "B", requiredSelected: true, allowTextInput: true, textInputLabel: "Tell us", tooltipText: "Made up tip", bodyHtml: "<p>Made up detail</p>" });
    expect(c).toMatchObject({ value: "C", childSelectionMode: "single", childOptions: [expect.objectContaining({ value: "C one", defaultSelected: true }), "C two"] });
  });

  it("reordering and removing keep each row's own value, and a new row gets a fresh one", async () => {
    const field = await question("SINGLE_CHOICE", [{ value: "v1", label: "One" }, { value: "v2", label: "Two" }, { value: "v3", label: "Three" }]);
    await save(field.id, { options: [row({ origin: 2, label: "Three" }), row({ origin: 0, label: "One" }), row({ label: "Two" })] });
    const values = ((await stored(field.id)).options as Record<string, unknown>[]).map((entry) => (typeof entry === "string" ? entry : entry.value));
    expect(values).toEqual(["v3", "v1", "Two"]);
  });

  it("a save that changes nothing leaves the stored options exactly as they were", async () => {
    const original = [{ value: "x", label: "X", extra: { deep: true } }, "Y"];
    const field = await question("DROPDOWN", original);
    await save(field.id, { options: [row({ origin: 0, label: "X" }), row({ origin: 1, label: "Y" })] });
    expect((await stored(field.id)).options).toEqual(original);
  });

  it("gives two new rows with the same wording different values", async () => {
    const field = await question("SINGLE_CHOICE", ["Keep"]);
    await save(field.id, { options: [row({ origin: 0, label: "Keep" }), row({ label: "Same" }), row({ label: "Same" })] });
    const values = ((await stored(field.id)).options as unknown[]).map((entry) => (typeof entry === "string" ? entry : (entry as { value: string }).value));
    expect(new Set(values).size).toBe(3);
  });
});

describe("choice settings save", () => {
  it("writes the four Oakcloud keys and leaves every other validation key as it was", async () => {
    const field = await question("MULTIPLE_CHOICE", ["a", "b", "c"], { validation: { tooltipText: "kept tip", maxLength: 12 } });
    await save(field.id, { choiceSettings: { layout: "buttons", inlineRight: true, minSelected: 2 } });
    expect((await stored(field.id)).validation).toEqual({ tooltipText: "kept tip", maxLength: 12, choiceLayout: "chips", choiceInlineRight: true, minSelectedOptions: 2 });
    await save(field.id, { choiceSettings: { layout: "list", inlineRight: false, minSelected: 0 } });
    expect((await stored(field.id)).validation).toEqual({ tooltipText: "kept tip", maxLength: 12 });
  });
});

describe("a question linked to a list", () => {
  it("linking writes the column and holds no copy; stopping use copies the list's choices onto the question", async () => {
    const preset = await db.formOptionPreset.create({ data: { workspaceId, name: "ZZ link list", normalizedKey: "zz link list", options: [{ value: "L1", label: "List one" }, { value: "L2", label: "List two" }], optionCount: 2 } });
    const field = await question("DROPDOWN", ["Own one", "Own two"]);
    await save(field.id, { presetId: preset.id });
    const linked = await stored(field.id);
    expect(linked.optionPresetId).toBe(preset.id);
    expect(JSON.stringify(linked.options ?? null)).not.toContain("List one");
    await save(field.id, { presetId: null });
    const unlinked = await stored(field.id);
    expect(unlinked.optionPresetId).toBeNull();
    expect(JSON.stringify(unlinked.options)).toContain("List two");
  });

  it("a linked question ignores posted rows (its choices belong to the list)", async () => {
    const preset = await db.formOptionPreset.create({ data: { workspaceId, name: "ZZ link list 2", normalizedKey: "zz link list 2", options: ["P", "Q"], optionCount: 2 } });
    const field = await question("DROPDOWN", null, { optionPresetId: preset.id });
    await save(field.id, { options: [row({ label: "Typed" })] });
    expect(JSON.stringify((await stored(field.id)).options ?? null)).not.toContain("Typed");
  });

  it("refuses a panel opened before another save removed a choice, and changes nothing", async () => {
    const original = [{ value: "red", label: "Red" }, { value: "green", label: "Green" }, { value: "blue", label: "Blue" }];
    const field = await question("SINGLE_CHOICE", original);
    // Person A removes Red.
    await save(field.id, { options: [row({ origin: 1, originValue: "green", label: "Green" }), row({ origin: 2, originValue: "blue", label: "Blue" })] });
    const afterA = (await stored(field.id)).options;
    // Person B still holds the old panel (indexes 0, 1, 2) and saves it with Required switched on.
    const stale = [0, 1, 2].map((origin) => row({ origin, originValue: original[origin]!.value, label: original[origin]!.label }));
    await expect(save(field.id, { isRequired: true, options: stale })).rejects.toThrow("These choices changed. Reload the page.");
    expect((await stored(field.id)).options).toEqual(afterA);
  });

  it("saves long wording through the rows: a 650-character label, a long tooltip and long detail", async () => {
    const long = "I confirm the wording of this long declaration in full, with every detail set out. ".repeat(8).trim();
    expect(long.length).toBeGreaterThan(600);
    const field = await question("MULTIPLE_CHOICE", [{ value: "decl", label: long, tooltipText: "t".repeat(900), bodyHtml: "<p>" + "d".repeat(6000) + "</p>" }]);
    await save(field.id, { isRequired: true, options: [row({ origin: 0, originValue: "decl", label: long, tooltipText: "t".repeat(900), bodyHtml: "<p>" + "d".repeat(6000) + "</p>" })] });
    const [first] = (await stored(field.id)).options as Record<string, unknown>[];
    expect(first).toMatchObject({ value: "decl", label: long });
  });

  it("refuses an out-of-date panel that would drop a choice someone else added", async () => {
    const field = await question("SINGLE_CHOICE", [{ value: "red", label: "Red" }, { value: "green", label: "Green" }]);
    const opened = ["red", "green"];
    // Person A adds Yellow.
    await save(field.id, { optionsOpenedWith: opened, options: [row({ origin: 0, originValue: "red", label: "Red" }), row({ origin: 1, originValue: "green", label: "Green" }), row({ label: "Yellow" })] });
    const afterA = (await stored(field.id)).options;
    expect(afterA).toHaveLength(3);
    // Person B still holds the two-choice panel; every row it sends matches, but the list is no longer the one it opened with.
    await expect(
      save(field.id, { isRequired: true, optionsOpenedWith: opened, options: [row({ origin: 0, originValue: "red", label: "Red" }), row({ origin: 1, originValue: "green", label: "Green" })] }),
    ).rejects.toThrow("These choices changed. Reload the page.");
    expect((await stored(field.id)).options).toEqual(afterA);
  });

  it("refuses an out-of-date panel that would drop a nested choice someone else added", async () => {
    const field = await question("MULTIPLE_CHOICE", [{ value: "p", label: "Parent", childOptions: [{ value: "c1", label: "Child one" }] }]);
    const parent = (children: unknown[], openedChildren: string[]) => row({ origin: 0, originValue: "p", label: "Parent", openedChildren, children });
    const kid = (origin: number | null, label: string, value: string | null) => row({ origin, originValue: value, label });
    // Person A adds a second nested choice.
    await save(field.id, { options: [parent([kid(0, "Child one", "c1"), kid(null, "Child two", null)], ["c1"])] });
    const afterA = (await stored(field.id)).options;
    // Person B saves the panel that opened with one nested choice.
    await expect(save(field.id, { isRequired: true, options: [parent([kid(0, "Child one", "c1")], ["c1"])] })).rejects.toThrow("These choices changed. Reload the page.");
    expect((await stored(field.id)).options).toEqual(afterA);
  });
});
