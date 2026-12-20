import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { getFormDropoff } from "@/server/forms/get-form-dropoff";
import { listDrafts } from "@/server/forms/list-drafts";
import { listFormCompletion } from "@/server/forms/list-form-completion";
import { publishForm } from "@/server/forms/publish-form";
import { Prisma } from "@/generated/prisma/client";
import { SAVED_DRAFTS_ONLY } from "@/server/forms/saved-drafts-only";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The drafts a page's Continue or Back leave behind (carry drafts): a week long, never shown to staff, turned into a saved draft by
// the person's own save, and a page post replaces only its own questions.
let storageDir: string;
let workspaceId: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let formId: string;
let keys: { a: string; b: string };

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-carry-"));
  process.env.STORAGE_PATH = storageDir;
  staff = await makeVaultUser("forms-carry", [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["forms", "DELETE"]]);
  workspaceId = staff.workspaceId;
  formId = (await createForm(staff.ctx, { title: "Client onboarding" })).id;
  const a = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "First answer" });
  const b = await addFormField(staff.ctx, { formId, type: "SHORT_TEXT", label: "Second answer" });
  keys = { a: a.key, b: b.key };
  await publishForm(staff.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

const respondent = (): Ctx => ({ userId: null, workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "Kopi Lane respondent", linkId: formId });
const DAY = 86_400_000;

describe("carry drafts", () => {
  it("are kept a week, and left out of the drafts table, the drop-off figures and the completion figure", async () => {
    const before = (await getFormDropoff(staff.ctx, formId)).drafts;
    const saved = await saveFormDraft(respondent(), { formId, answers: { [keys.a]: "one" }, recovery: true, carryOnly: true, onlyKeys: [keys.a] });
    const row = await db.formDraft.findUniqueOrThrow({ where: { id: saved.draftId } });
    expect(row.metadata).toMatchObject({ carryOnly: true });
    expect((row.expiresAt.getTime() - Date.now()) / DAY).toBeLessThan(7.1);
    expect((await listDrafts(staff.ctx, formId)).map((d) => d.id)).not.toContain(saved.draftId);
    expect((await getFormDropoff(staff.ctx, formId)).drafts).toBe(before);
    // Completion counts the same saved drafts: a carry draft alone gives no figure for this form.
    expect(await db.formDraft.count({ where: { formId, ...SAVED_DRAFTS_ONLY } })).toBe(await db.formDraft.count({ where: { formId, metadata: { equals: Prisma.DbNull } } }));
    expect((await listFormCompletion(staff.ctx)).has(formId)).toBe(false);
  });

  it("become saved drafts, listed and kept 30 days, when the person saves", async () => {
    const first = await saveFormDraft(respondent(), { formId, answers: { [keys.a]: "one" }, recovery: true, carryOnly: true, onlyKeys: [keys.a] });
    const token = first.token;
    await saveFormDraft(respondent(), { formId, draftToken: token, answers: { [keys.b]: "two" }, onlyKeys: [keys.b] });
    const row = await db.formDraft.findUniqueOrThrow({ where: { id: first.draftId } });
    expect(row.metadata).not.toHaveProperty("carryOnly");
    expect((row.expiresAt.getTime() - Date.now()) / DAY).toBeGreaterThan(29);
    expect((await listDrafts(staff.ctx, formId)).map((d) => d.id)).toContain(first.draftId);
  });

  it("stay carry drafts when a failed submit keeps what was typed", async () => {
    const first = await saveFormDraft(respondent(), { formId, answers: { [keys.a]: "one" }, recovery: true, carryOnly: true, onlyKeys: [keys.a] });
    await saveFormDraft(respondent(), { formId, draftToken: first.token, answers: { [keys.b]: "two" }, recovery: true });
    const row = await db.formDraft.findUniqueOrThrow({ where: { id: first.draftId } });
    expect(row.metadata).toMatchObject({ carryOnly: true });
  });
});

describe("saved drafts with other notes in their metadata", () => {
  it("are still listed to staff", async () => {
    const row = await db.formDraft.create({ data: { workspaceId, formId, draftTokenHash: "h" + Math.random().toString(16).slice(2), draftTokenEncrypted: "x", answers: {}, metadata: { seenKeys: [keys.a] }, expiresAt: new Date(Date.now() + DAY) } });
    expect((await listDrafts(staff.ctx, formId)).map((d) => d.id)).toContain(row.id);
  });
});

describe("a page post (onlyKeys)", () => {
  it("replaces its own questions and keeps the answers of every other page; without it the draft would be replaced whole", async () => {
    const first = await saveFormDraft(respondent(), { formId, answers: { [keys.a]: "one" }, recovery: true, carryOnly: true, onlyKeys: [keys.a] });
    await saveFormDraft(respondent(), { formId, draftToken: first.token, answers: { [keys.b]: "two" }, recovery: true, carryOnly: true, onlyKeys: [keys.b] });
    expect((await db.formDraft.findUniqueOrThrow({ where: { id: first.draftId } })).answers).toEqual({ [keys.a]: "one", [keys.b]: "two" });
    await saveFormDraft(respondent(), { formId, draftToken: first.token, answers: { [keys.a]: "" }, recovery: true, carryOnly: true, onlyKeys: [keys.a] });
    expect((await db.formDraft.findUniqueOrThrow({ where: { id: first.draftId } })).answers).toEqual({ [keys.b]: "two" });
    await saveFormDraft(respondent(), { formId, draftToken: first.token, answers: { [keys.a]: "again" }, recovery: true });
    expect((await db.formDraft.findUniqueOrThrow({ where: { id: first.draftId } })).answers).toEqual({ [keys.a]: "again" });
  });
});
