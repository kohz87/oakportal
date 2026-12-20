import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeFormPublicCtx } from "@/server/forms/public/make-form-public-ctx";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// The draft lifetime follows the form's drafts setting (Oakcloud's key and default). Each case is a made-up form.
let workspaceId: string;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const staff = await makeVaultUser("forms-draft-lifetime", [["forms", "READ"]]);
  workspaceId = staff.workspaceId;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

async function makeForm(settings: unknown) {
  const suffix = randomBytes(4).toString("hex");
  return db.form.create({
    data: {
      workspaceId,
      title: "Harbourline Logistics onboarding",
      slug: "dl-" + suffix,
      publicId: "dl-" + suffix,
      status: "PUBLISHED",
      settings: settings as never,
    },
  });
}

const DAY = 86_400_000;

describe("draft lifetime from settings.drafts", () => {
  const cases: [string, unknown, number][] = [
    ["no settings", null, 30],
    ["autoDeleteDays 5", { drafts: { autoDeleteDays: 5 } }, 5],
    ["drafts section with no number (the save-later switch)", { drafts: { enabled: true } }, 30],
    ["junk number reads as the default of 14", { drafts: { autoDeleteDays: "abc" } }, 14],
    ["autoDeleteDays 999 clamps to 365", { drafts: { autoDeleteDays: 999 } }, 365],
  ];
  for (const [label, settings, days] of cases) {
    it(`gives ${days} days for ${label}`, async () => {
      const form = await makeForm(settings);
      await saveFormDraft(makeFormPublicCtx(workspaceId, form.id), { formId: form.id, answers: { notes: "x" }, draftId: null, contactLinkId: null });
      const draft = await db.formDraft.findFirstOrThrow({ where: { formId: form.id } });
      const span = draft.expiresAt.getTime() - draft.lastSavedAt.getTime();
      expect(Math.abs(span - days * DAY)).toBeLessThan(1000);
    });
  }
});

describe("a save after staff extended the draft", () => {
  it("renews an unextended draft by the lifetime, and never cuts back a later date staff gave", async () => {
    const form = await makeForm({ drafts: { autoDeleteDays: 5 } });
    const ctx = makeFormPublicCtx(workspaceId, form.id);
    const first = await saveFormDraft(ctx, { formId: form.id, answers: { notes: "x" }, draftId: null, contactLinkId: null });
    // Unextended: a second save keeps the lifetime (5 days from now).
    await saveFormDraft(ctx, { formId: form.id, answers: { notes: "y" }, draftToken: first.token, draftId: null, contactLinkId: null });
    const renewed = await db.formDraft.findFirstOrThrow({ where: { formId: form.id } });
    expect(Math.abs(renewed.expiresAt.getTime() - Date.now() - 5 * DAY)).toBeLessThan(5000);
    // Staff gave it 60 days: the next save by the respondent leaves that date alone.
    const extended = new Date(Date.now() + 60 * DAY);
    await db.formDraft.update({ where: { id: renewed.id }, data: { expiresAt: extended } });
    await saveFormDraft(ctx, { formId: form.id, answers: { notes: "z" }, draftToken: first.token, draftId: null, contactLinkId: null });
    const after = await db.formDraft.findUniqueOrThrow({ where: { id: renewed.id } });
    expect(after.expiresAt.getTime()).toBe(extended.getTime());
  });
});

