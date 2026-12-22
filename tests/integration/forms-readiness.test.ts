import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { FormFieldType } from "@/generated/prisma/enums";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { loadBuilderReadiness } from "@/app/(staff)/documents/forms/[id]/builder/_lib/load-builder-readiness";
import { createForm } from "@/server/forms/create-form";
import { listPublishReadiness } from "@/server/forms/list-publish-readiness";
import { setFormStatus } from "@/server/forms/set-form-status";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Publish readiness: what publishing refuses, what the builder card lists, and that a form which publishes today still does.
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => Buffer.from("pdf"),
}));

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

let workspaceId: string;
let ctx: Ctx;

beforeAll(async () => {
  const ws = await makeWorkspace("forms-readiness");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Staff" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

interface Row {
  key: string;
  type: FormFieldType;
  label: string | null;
  validation?: unknown;
  condition?: unknown;
}

// A made-up draft form with the questions in the order given.
async function makeForm(title: string, rows: Row[]) {
  const form = await createForm(ctx, { title: "ZZ UX TEST " + title + " " + randomBytes(3).toString("hex") });
  for (const [index, row] of rows.entries()) {
    await db.formField.create({
      data: {
        workspaceId,
        formId: form.id,
        type: row.type,
        key: row.key,
        label: row.label,
        position: index + 1,
        options: { choices: [], mapTo: null, presetId: null } as never,
        ...(row.validation === undefined ? {} : { validation: row.validation as never }),
        ...(row.condition === undefined ? {} : { condition: row.condition as never }),
      },
    });
  }
  return form.id;
}

// The same inputs the publish refusal and the builder card are built from, read from the stored rows.
async function readinessOf(formId: string) {
  const form = await db.form.findUniqueOrThrow({ where: { id: formId } });
  const fields = await db.formField.findMany({ where: { formId }, orderBy: { position: "asc" } });
  return listPublishReadiness({
    status: form.status,
    questions: fields.map((field) => ({
      id: field.id,
      label: field.label,
      key: field.key,
      type: field.type,
      inputType: field.inputType,
      options: field.options,
      condition: field.condition,
      validation: field.validation,
      isRequired: field.isRequired,
      optionPresetId: field.optionPresetId,
    })),
    settings: form.settings,
  });
}

describe("publish readiness for a form", () => {
  it("refuses a required dropdown linked to an empty list, on the card and on publishing, and only warns for an optional one", async () => {
    const list = await db.formOptionPreset.create({ data: { workspaceId, name: "ZZ UX TEST empty", normalizedKey: "zz ux test empty " + randomBytes(3).toString("hex"), options: [], optionCount: 0 } });
    const formId = await makeForm("Empty list", [{ key: "colour", type: "DROPDOWN", label: "Colour" }]);
    await db.formField.updateMany({ where: { formId }, data: { optionPresetId: list.id, isRequired: true } });
    expect((await loadBuilderReadiness(ctx, formId)).blockers.map((item) => item.message).join(" ")).toContain("Colour is required, but its list of choices is empty or missing");
    await expect(setFormStatus(ctx, formId, "PUBLISHED")).rejects.toThrow("empty or missing");
    await db.formField.updateMany({ where: { formId }, data: { isRequired: false } });
    const optional = await loadBuilderReadiness(ctx, formId);
    expect(optional.blockers).toEqual([]);
    expect(optional.warnings.map((item) => item.message).join(" ")).toContain("Colour is linked to a list that is empty or missing");
    expect((await setFormStatus(ctx, formId, "PUBLISHED")).status).toBe("PUBLISHED");
  });

  it("still publishes a form with an unlabelled question, an upload with no size limit, and no email question", async () => {
    const formId = await makeForm("Publishes today", [
      { key: "unlabelled", type: "SHORT_TEXT", label: null },
      { key: "upload_file", type: "FILE_UPLOAD", label: "Upload a document" },
    ]);
    const published = await setFormStatus(ctx, formId, "PUBLISHED");
    expect(published.status).toBe("PUBLISHED");
    expect((await readinessOf(formId)).blockers).toEqual([]);
  });

  it("refuses to publish with no questions, using the same message the readiness blocker gives", async () => {
    const formId = await makeForm("No questions", []);
    const readiness = await readinessOf(formId);
    expect(readiness.blockers).toHaveLength(1);
    await expect(setFormStatus(ctx, formId, "PUBLISHED")).rejects.toThrow(readiness.blockers[0].message);
    expect((await db.form.findUniqueOrThrow({ where: { id: formId } })).status).toBe("DRAFT");
  });

  it("refuses to publish a rule that points at a missing question, with the readiness blocker's message", async () => {
    const formId = await makeForm("Missing rule", [
      { key: "company_type", type: "SINGLE_CHOICE", label: "Company type" },
      {
        key: "note",
        type: "SHORT_TEXT",
        label: "Note",
        condition: { logic: "and", rules: [{ fieldKey: "no_such_question", operator: "not_empty" }] },
      },
    ]);
    const readiness = await readinessOf(formId);
    expect(readiness.blockers.length).toBeGreaterThan(0);
    await expect(setFormStatus(ctx, formId, "PUBLISHED")).rejects.toThrow(readiness.blockers[0].message);
  });

  it("loads the builder card's blockers and warnings from the stored form, and they match the publish refusal", async () => {
    const formId = await makeForm("Builder card", [
      { key: "company_type", type: "SINGLE_CHOICE", label: "Company type" },
      { key: "unlabelled", type: "SHORT_TEXT", label: null },
      {
        key: "note",
        type: "SHORT_TEXT",
        label: "Note",
        condition: { fieldKey: "no_such_question", operator: "not_empty" },
      },
    ]);
    const readiness = await loadBuilderReadiness(ctx, formId);
    expect(readiness.blockers.length).toBeGreaterThan(0);
    expect(readiness.warnings.length).toBeGreaterThan(0);
    expect(readiness.blockers).toEqual((await readinessOf(formId)).blockers);
    await expect(setFormStatus(ctx, formId, "PUBLISHED")).rejects.toThrow(readiness.blockers[0].message);
  });
});
