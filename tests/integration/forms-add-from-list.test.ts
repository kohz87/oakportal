import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { ensureBuiltInOptionLists } from "@/server/forms/ensure-built-in-option-lists";
import { getForm } from "@/server/forms/get-form";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { newId } from "@/lib/ids/new-id";
import { personCtx } from "./helpers/person-ctx";

// "Add question" with a dropdown fed by a saved list. All data is made up.
let workspaceId = "";
let ctx: Ctx;
let formId = "";

beforeAll(async () => {
  const ws = await makeWorkspace("add-from-list");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"]]);
  const user = await makeUser({ name: "ZZ UX TEST Editor" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  await db.ssicCode.create({ data: { workspaceId: ws.id, code: "99001", description: "ZZ UX TEST activity" } });
  formId = (await createForm(ctx, { title: "ZZ UX TEST from a list" })).id;
  await ensureBuiltInOptionLists(ctx);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("add a dropdown from a list", () => {
  it("saves a Dropdown linked to the SSIC list, and the public side gets the codes", async () => {
    const ssic = await db.formOptionPreset.findFirstOrThrow({ where: { workspaceId, builtInKey: "ssic" } });
    const field = await addFormField(ctx, { formId, type: "DROPDOWN", label: "Primary activity", presetId: ssic.id });
    expect(field.type).toBe("DROPDOWN");
    expect(field.optionPresetId).toBe(ssic.id);
    const form = await getForm(ctx, formId);
    const [resolved] = await resolvePresetOptions(ctx, form.fields.filter((row) => row.id === field.id));
    const choices = (resolved!.options as { choices: { value: string; label: string }[] }).choices;
    expect(choices).toEqual([{ value: "99001", label: "99001 - ZZ UX TEST activity" }]);
  });

  it("a list that does not exist is refused, and so is a list on a question that is not a dropdown", async () => {
    await expect(addFormField(ctx, { formId, type: "DROPDOWN", label: "Nope", presetId: "no-such-list" })).rejects.toThrow("That list was not found.");
    const countries = await db.formOptionPreset.findFirstOrThrow({ where: { workspaceId, builtInKey: "countries" } });
    await expect(addFormField(ctx, { formId, type: "SHORT_TEXT", label: "Nope too", presetId: countries.id })).rejects.toThrow();
    expect(await db.formField.count({ where: { formId, label: { in: ["Nope", "Nope too"] } } })).toBe(0);
  });

  it("a list chosen but not given is refused with a message on the list, and a plain empty Dropdown is still accepted", async () => {
    await expect(addFormField(ctx, { formId, type: "DROPDOWN", label: "ZZ UX TEST no list", fromList: true })).rejects.toThrow("Choose a list.");
    expect(await db.formField.count({ where: { formId, label: "ZZ UX TEST no list" } })).toBe(0);
    await expect(addFormField(ctx, { formId, type: "DROPDOWN", label: "ZZ UX TEST plain" })).resolves.toBeTruthy();
  });

  it("another workspace's list is not found", async () => {
    const other = await makeWorkspace("add-from-list-other");
    try {
      const foreign = await db.formOptionPreset.create({ data: { id: newId(), workspaceId: other.id, name: "ZZ UX TEST foreign", normalizedKey: "zz ux test foreign", options: [], optionCount: 0 } });
      await expect(addFormField(ctx, { formId, type: "DROPDOWN", label: "ZZ UX TEST foreign", presetId: foreign.id })).rejects.toThrow("That list was not found.");
      expect(await db.formField.count({ where: { formId, label: "ZZ UX TEST foreign" } })).toBe(0);
    } finally {
      await deleteTestWorkspace(db, other.id);
    }
  });
});
