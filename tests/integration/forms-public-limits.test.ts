import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { submitPublicForm } from "@/server/forms/public/submit-public-form";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Typed text limits, checked by the same rule in the browser and on the server. Signature cases live with the signature
// check in fm-choices; these cover the text limits only. A long answer is never cut: an over-long one is refused.
let workspaceId: string;
let formId: string;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  const staff = await makeVaultUser("forms-public-limits", [["forms", "READ"]]);
  workspaceId = staff.workspaceId;
  const suffix = randomBytes(4).toString("hex");
  const form = await db.form.create({
    data: { workspaceId, title: "Harbourline Logistics onboarding", slug: "pl-" + suffix, publicId: "pl-" + suffix, status: "PUBLISHED" },
  });
  formId = form.id;
  await db.formField.create({
    data: { workspaceId, formId, type: "LONG_TEXT", key: "notes", label: "Notes", isRequired: false, position: 1, options: { choices: [] } as never },
  });
  await db.formField.create({
    data: { workspaceId, formId, type: "SHORT_TEXT", key: "ref", label: "Reference", isRequired: false, position: 2, options: { choices: [] } as never },
  });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

function submit(answers: Record<string, unknown>) {
  return submitPublicForm(makeFormPublicCtx(workspaceId, formId), { formId, answers, uploads: [], draftId: null, contactLinkId: null });
}

describe("public text limits", () => {
  it("stores a long answer of 6000 characters in full", async () => {
    const { submissionId } = await submit({ notes: "a".repeat(6000), ref: "R-1" });
    const row = await db.formSubmission.findUniqueOrThrow({ where: { id: submissionId } });
    expect((row.answers as Record<string, string>).notes).toHaveLength(6000);
  });

  it("refuses a long answer of 20001 characters with the limit in the message", async () => {
    const error = await submit({ notes: "a".repeat(20001), ref: "R-2" }).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).fieldErrors.notes).toEqual(["Keep this answer under 20000 characters."]);
  });

  it("stores a short answer of 500 characters and refuses 501", async () => {
    await expect(submit({ ref: "x".repeat(500) })).resolves.toEqual({ submissionId: expect.any(String), created: true });
    await expect(submit({ ref: "x".repeat(501) })).rejects.toThrow(ValidationError);
  });
});
