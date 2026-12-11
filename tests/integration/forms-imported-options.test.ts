import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormField } from "@/server/forms/save-form-field";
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
// The shape an import leaves in the options column: a bare list of strings or {label, value} entries.
const IMPORTED = ["Ordinary", { label: "Preference shares", value: "Preference" }];
const CONDITION = { fieldKey: "company_status", operator: "equals", value: "Dormant" };

let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-imported-options");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// A made-up question as the import leaves it. The panel shows no choices for it, so it posts an empty list.
async function importedQuestion(type: "DROPDOWN" | "SINGLE_CHOICE", title: string) {
  const form = await createForm(ctx, { title });
  const field = await addFormField(ctx, { formId: form.id, type, label: "Share class", choices: ["A", "B"] });
  await db.formField.update({ where: { id: field.id }, data: { options: IMPORTED, condition: CONDITION } });
  return { formId: form.id, fieldId: field.id, base: { formId: form.id, fieldId: field.id, label: "Share class (edited)", isRequired: true, choices: [] as string[] } };
}

const stored = (id: string) => db.formField.findUniqueOrThrow({ where: { id } });

describe("saving an imported question", () => {
  for (const type of ["DROPDOWN", "SINGLE_CHOICE"] as const) {
    it("keeps the stored options and condition of a " + type + " without retyping the choices", async () => {
      const made = await importedQuestion(type, "Keep " + type);
      await saveFormField(ctx, made.base);
      const row = await stored(made.fieldId);
      expect(row.label).toBe("Share class (edited)");
      expect(row.options).toEqual(IMPORTED);
      expect(row.condition).toEqual(CONDITION);
    });
  }
  it("refuses a record mapping that would erase the imported list", async () => {
    const made = await importedQuestion("DROPDOWN", "Mapping");
    await expect(saveFormField(ctx, { ...made.base, mapTo: "contact.nationality" })).rejects.toThrow(/would erase/);
    expect((await stored(made.fieldId)).options).toEqual(IMPORTED);
  });
  it("replaces the options when the person types new choices", async () => {
    const made = await importedQuestion("SINGLE_CHOICE", "Retyped");
    await saveFormField(ctx, { ...made.base, choices: ["Yes", "No"] });
    expect((await stored(made.fieldId)).options).toMatchObject({ choices: ["Yes", "No"] });
  });
  it("names an unlabelled blocking question in plain words, not by its key", async () => {
    const made = await importedQuestion("DROPDOWN", "Unlabelled");
    await db.formField.update({ where: { id: made.fieldId }, data: { label: null } });
    await expect(publishForm(ctx, made.formId)).rejects.toThrow(/\(Untitled question\)/);
  });
});
