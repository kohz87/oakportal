import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { archiveForm } from "@/server/forms/archive-form";
import { createForm } from "@/server/forms/create-form";
import { getForm } from "@/server/forms/get-form";
import { listForms } from "@/server/forms/list-forms";
import { publishForm } from "@/server/forms/publish-form";
import { removeFormField } from "@/server/forms/remove-form-field";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { setFieldMapping } from "@/server/forms/set-field-mapping";
import { unpublishForm } from "@/server/forms/unpublish-form";
import { updateFormField } from "@/server/forms/update-form-field";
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
  ["forms", "DELETE"],
];

let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-builder");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("form builder services", () => {
  it("creates an unpublished form with a public id and a unique slug", async () => {
    const first = await createForm(ctx, { title: "Client onboarding" });
    // A different name that makes the same slug.
    const second = await createForm(ctx, { title: "Client onboarding!" });
    expect(first.status).toBe("DRAFT");
    expect(first.publicId.length).toBeGreaterThanOrEqual(12);
    expect(second.slug).toBe("client-onboarding-2");
  });

  it("adds questions in order with unique answer keys", async () => {
    const form = await createForm(ctx, { title: "Director details update" });
    await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Full name", isRequired: true });
    await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Full name" });
    const loaded = await getForm(ctx, form.id);
    expect(loaded.fields.map((field) => field.key)).toEqual(["full_name", "full_name_2"]);
    expect(loaded.fields.map((field) => field.position)).toEqual([1, 2]);
  });

  it("refuses to publish a form with no questions", async () => {
    const form = await createForm(ctx, { title: "Empty form" });
    await expect(publishForm(ctx, form.id)).rejects.toThrow(ValidationError);
  });

  it("publishes, unpublishes and archives, and lists by status", async () => {
    const form = await createForm(ctx, { title: "Status form" });
    await addFormField(ctx, { formId: form.id, type: "LONG_TEXT", label: "Notes" });
    expect((await publishForm(ctx, form.id)).status).toBe("PUBLISHED");
    expect((await unpublishForm(ctx, form.id)).status).toBe("DRAFT");
    expect((await archiveForm(ctx, form.id)).status).toBe("ARCHIVED");
    const archived = await listForms(ctx, { status: "ARCHIVED" });
    expect(archived.map((row) => row.id)).toContain(form.id);
  });

  it("reorders questions and refuses a stale list", async () => {
    const form = await createForm(ctx, { title: "Reorder form" });
    const a = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Alpha" });
    const b = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Beta" });
    await reorderFormFields(ctx, { formId: form.id, fieldIds: [b.id, a.id] });
    const reordered = await getForm(ctx, form.id);
    expect(reordered.fields.map((field) => field.key)).toEqual(["beta", "alpha"]);
    await expect(reorderFormFields(ctx, { formId: form.id, fieldIds: [a.id] })).rejects.toThrow(ConflictError);
  });

  it("allows one question per record field and clears a mapping", async () => {
    const form = await createForm(ctx, { title: "Mapping form" });
    const name = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Company name" });
    const other = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Trading name" });
    await setFieldMapping(ctx, { formId: form.id, fieldId: name.id, mapTo: "company.name" });
    await expect(setFieldMapping(ctx, { formId: form.id, fieldId: other.id, mapTo: "company.name" })).rejects.toThrow(ConflictError);
    await setFieldMapping(ctx, { formId: form.id, fieldId: name.id, mapTo: null });
    await setFieldMapping(ctx, { formId: form.id, fieldId: other.id, mapTo: "company.name" });
    const loaded = await getForm(ctx, form.id);
    expect(loaded.fields.filter((field) => field.id === other.id)[0]?.options).toMatchObject({ mapTo: "company.name" });
  });

  it("refuses to map an ID number onto a non-text question", async () => {
    const form = await createForm(ctx, { title: "Upload form" });
    const upload = await addFormField(ctx, { formId: form.id, type: "FILE_UPLOAD", label: "Passport scan" });
    await expect(setFieldMapping(ctx, { formId: form.id, fieldId: upload.id, mapTo: "contact.idNumber" })).rejects.toThrow(ValidationError);
  });

  it("updates wording and removes a question, closing the gap in the order", async () => {
    const form = await createForm(ctx, { title: "Remove form" });
    const a = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "One" });
    const b = await addFormField(ctx, { formId: form.id, type: "SHORT_TEXT", label: "Two" });
    await updateFormField(ctx, { formId: form.id, fieldId: a.id, label: "One (edited)", choices: [] });
    await removeFormField(ctx, { formId: form.id, fieldId: a.id });
    const loaded = await getForm(ctx, form.id);
    expect(loaded.fields.map((field) => field.id)).toEqual([b.id]);
    expect(loaded.fields[0]?.position).toBe(1);
  });
});
