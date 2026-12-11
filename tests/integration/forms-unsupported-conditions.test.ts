import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { loadFormPreview } from "@/app/(staff)/preview/_lib/load-form-preview";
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

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-unsupported-conditions");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// A made-up form with two questions. The second one carries the stored condition the test gives it, built from the first's key.
async function makeFormWithCondition(title: string, condition: (companyKey: string) => unknown) {
  const form = await createForm(ctx, { title });
  const company = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Company status" });
  const dormant = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Dormant details" });
  await db.formField.update({ where: { id: dormant.id }, data: { condition: condition(company.key) as never } });
  return { formId: form.id, dormantId: dormant.id, dormantCondition: condition(company.key) };
}

describe("publishing a form with imported conditions", () => {
  it("refuses an imported {fieldKey, operator, value} condition and names the question", async () => {
    const made = await makeFormWithCondition("Imported operator form", (key) => ({ fieldKey: key, operator: "equals", value: "Dormant" }));
    const attempt = publishForm(ctx, made.formId);
    await expect(attempt).rejects.toThrow(ValidationError);
    await expect(attempt).rejects.toThrow(/cannot apply/);
    await expect(attempt).rejects.toThrow(/Dormant details/);
    const row = await db.form.findUniqueOrThrow({ where: { id: made.formId } });
    expect(row.status).toBe("DRAFT");
  });

  it("refuses an imported {logic, rules} condition", async () => {
    const made = await makeFormWithCondition("Imported rules form", (key) => ({
      logic: "and",
      rules: [{ fieldKey: key, operator: "equals", value: "Dormant" }],
    }));
    await expect(publishForm(ctx, made.formId)).rejects.toThrow(/cannot apply/);
    const row = await db.form.findUniqueOrThrow({ where: { id: made.formId } });
    expect(row.status).toBe("DRAFT");
  });

  it("refuses a form that is already published when it has an imported condition, and leaves it published", async () => {
    const made = await makeFormWithCondition("Already live form", (key) => ({ fieldKey: key, operator: "equals", value: "Dormant" }));
    await db.form.update({ where: { id: made.formId }, data: { status: "PUBLISHED" } });
    await expect(publishForm(ctx, made.formId)).rejects.toThrow(/cannot apply/);
    const row = await db.form.findUniqueOrThrow({ where: { id: made.formId } });
    expect(row.status).toBe("PUBLISHED");
  });

  it("publishes a form whose condition Oakportal can apply", async () => {
    const made = await makeFormWithCondition("Supported condition form", (key) => ({ fieldKey: key, equals: "Dormant" }));
    await publishForm(ctx, made.formId);
    const row = await db.form.findUniqueOrThrow({ where: { id: made.formId } });
    expect(row.status).toBe("PUBLISHED");
  });

  it("flags the affected question in the staff preview and leaves the others unflagged", async () => {
    const made = await makeFormWithCondition("Preview warning form", (key) => ({ fieldKey: key, operator: "equals", value: "Dormant" }));
    const preview = await loadFormPreview(ctx, made.formId);
    expect(preview.unsupportedConditionCount).toBe(1);
    const dormant = preview.form.fields.find((field) => field.label === "Dormant details");
    const company = preview.form.fields.find((field) => field.label === "Company status");
    expect(dormant?.conditionUnsupported).toBe(true);
    expect(company?.conditionUnsupported).not.toBe(true);
  });

  it("keeps the stored condition unchanged after a refused publish", async () => {
    const made = await makeFormWithCondition("Unchanged condition form", (key) => ({ fieldKey: key, operator: "equals", value: "Dormant" }));
    await expect(publishForm(ctx, made.formId)).rejects.toThrow(/cannot apply/);
    const row = await db.formField.findUniqueOrThrow({ where: { id: made.dormantId } });
    expect(row.condition).toEqual(made.dormantCondition);
  });
});
