import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { updateFormField } from "@/server/forms/update-form-field";
import { createCompany } from "@/server/companies/create-company";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { listRates } from "@/server/fx/list-rates";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("NEXT_REDIRECT " + url);
  },
  unstable_rethrow: () => {},
}));

import { createContactAction } from "@/app/(staff)/contacts/actions/create-contact-action";
import { createTaskAction } from "@/app/(staff)/tasks/actions/create-task-action";
import { readPossibleMatches } from "@/app/(staff)/contacts/actions/read-possible-matches";

const GRANTS = [
  ["tasks", "READ"], ["tasks", "CREATE"], ["contacts", "READ"], ["contacts", "CREATE"], ["companies", "READ"], ["companies", "CREATE"],
  ["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["fx", "READ"], ["deadlines", "READ"],
] as [string, "READ" | "CREATE" | "UPDATE"][];

let workspaceId: string;
let ctx: Ctx;
let companyId: string;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("validation-gaps");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  ctx = personCtx(user.id, ws.id, role.id);
  mocks.requireCtx.mockResolvedValue(ctx);
  companyId = (await createCompany(ctx, { uen: "202699201A", name: "Task Test Holdings" })).id;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("Create task", () => {
  it("needs a title and a company, and creates nothing without them", async () => {
    const before = await db.task.count({ where: { workspaceId } });
    const result = await createTaskAction(null, form({ title: "", companyId: "" }));
    expect(result).toMatchObject({ ok: false, fieldErrors: { title: expect.any(Array), companyId: expect.any(Array) } });
    expect(await db.task.count({ where: { workspaceId } })).toBe(before);
  });

  it("creates the task with the typed title for a company, and with an explicit no-company choice", async () => {
    const withCompany = await createTaskAction(null, form({ title: "File the annual return", companyId }));
    expect(withCompany.ok).toBe(true);
    const row = await db.task.findFirstOrThrow({ where: { workspaceId, title: "File the annual return" } });
    expect(row.companyId).toBe(companyId);
    const noCompany = await createTaskAction(null, form({ title: "Tidy the shared drive", companyId: "", noCompany: "on" }));
    expect(noCompany.ok).toBe(true);
    expect((await db.task.findFirstOrThrow({ where: { workspaceId, title: "Tidy the shared drive" } })).companyId).toBeNull();
  });
});

describe("Add contact possible match", () => {
  const values = { contactType: "CORPORATE", fullName: "Kopi Lane Pte. Ltd.", nationality: "Singapore", identificationType: "UEN", idNumber: "", email: "", phone: "" };

  it("warns before creating a contact whose name matches an existing one, and creates it when confirmed", async () => {
    await db.contact.create({ data: { workspaceId, fullName: "KOPI LANE PTE LTD (ACRA)", canonicalName: "kopi lane pte ltd acra", contactType: "CORPORATE" } });
    const warned = await createContactAction(null, form(values));
    expect(warned.ok).toBe(false);
    expect(readPossibleMatches(warned).matches).toEqual([expect.objectContaining({ fullName: "KOPI LANE PTE LTD (ACRA)", why: "SIMILAR_NAME" })]);
    expect(await db.contact.count({ where: { workspaceId, fullName: "Kopi Lane Pte. Ltd." } })).toBe(0);

    await expect(createContactAction(null, form({ ...values, confirmPossibleMatch: "yes", warnedName: "Kopi Lane Pte. Ltd.", warnedEmail: "", warnedPhone: "" }))).rejects.toThrow(/NEXT_REDIRECT/);
    expect(await db.contact.count({ where: { workspaceId, fullName: "Kopi Lane Pte. Ltd." } })).toBe(1);
  });

  it("ignores Create anyway when the name, email or phone changed since the warning", async () => {
    await db.contact.create({ data: { workspaceId, fullName: "Orchard Trading", canonicalName: "orchard trading", contactType: "CORPORATE" } });
    const typed = { ...values, fullName: "Orchard Trading Pte Ltd" };
    const warned = await createContactAction(null, form(typed));
    expect(readPossibleMatches(warned).warned).toEqual({ fullName: "Orchard Trading Pte Ltd", email: "", phone: "" });
    const stale = await createContactAction(null, form({ ...typed, fullName: "Orchard Trading (Singapore)", confirmPossibleMatch: "yes", warnedName: "Orchard Trading Pte Ltd", warnedEmail: "", warnedPhone: "" }));
    expect(stale.ok).toBe(false);
    expect(readPossibleMatches(stale).matches).toHaveLength(1);
    expect(await db.contact.count({ where: { workspaceId, fullName: { startsWith: "Orchard Trading" } } })).toBe(1);
  });

  it("still checks every field when Create anyway is pressed", async () => {
    const result = await createContactAction(
      null,
      form({ ...values, fullName: "Kopi Lane Pte. Ltd.", email: "not-an-email", confirmPossibleMatch: "yes", warnedName: "Kopi Lane Pte. Ltd.", warnedEmail: "not-an-email", warnedPhone: "" }),
    );
    expect(result).toMatchObject({ ok: false, fieldErrors: { email: expect.any(Array) } });
  });

  it("creates a contact with a new name without any warning", async () => {
    await expect(createContactAction(null, form({ ...values, fullName: "Harbourline Logistics" }))).rejects.toThrow(/NEXT_REDIRECT/);
  });
});

describe("choice questions", () => {
  it("need two choices when added or when their choices are changed", async () => {
    const created = await createForm(ctx, { title: "Choice rules" });
    const base = { formId: created.id, label: "Preferred contact" };
    await expect(addFormField(ctx, { ...base, type: "SINGLE_CHOICE", choices: ["Email"] })).rejects.toBeInstanceOf(ValidationError);
    await expect(addFormField(ctx, { ...base, type: "MULTIPLE_CHOICE" })).rejects.toThrow(/at least 2 different choices/);
    const field = await addFormField(ctx, { ...base, type: "SINGLE_CHOICE", choices: ["Email", "Phone"] });
    const error = await updateFormField(ctx, { formId: created.id, fieldId: field.id, choices: ["Email"] }).catch((e) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.fieldErrors.choices).toHaveLength(1);
    await expect(updateFormField(ctx, { formId: created.id, fieldId: field.id, choices: ["Email", "Phone", "Post"] })).resolves.toBeTruthy();
  });
});

describe("reversed date ranges", () => {
  it("are refused by the deadline and exchange-rate lists", async () => {
    await expect(listDeadlines(ctx, { from: "2027-12-31", to: "2026-01-01" })).rejects.toBeInstanceOf(ValidationError);
    await expect(listRates(ctx, { from: "2027-12-31", to: "2026-01-01" })).rejects.toBeInstanceOf(ValidationError);
    await expect(listRates(ctx, { from: "2026-01-01", to: "2027-12-31" })).resolves.toBeInstanceOf(Array);
  });
});
