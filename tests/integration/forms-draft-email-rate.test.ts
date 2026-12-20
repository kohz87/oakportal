import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { checkDraftEmailRate } from "@/server/forms/public/check-draft-email-rate";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Real rate-limit table (authAttempt). Each test uses its own made-up draft and form ids.
const suffix = randomBytes(4).toString("hex");
const draftA = "draft-a-" + suffix;
const draftB = "draft-b-" + suffix;
const formId = "form-" + suffix;
let workspaceId: string;

async function setup() {
  const staff = await makeVaultUser("forms-draft-rate", [["forms", "READ"]]);
  workspaceId = staff.workspaceId;
}

afterAll(async () => {
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "form-draft-mail:" } } });
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("draft email rate limit", () => {
  it("allows three emails for one draft, then refuses the fourth", async () => {
    await setup();
    expect(await checkDraftEmailRate(draftA, formId)).toBe(true);
    expect(await checkDraftEmailRate(draftA, formId)).toBe(true);
    expect(await checkDraftEmailRate(draftA, formId)).toBe(true);
    expect(await checkDraftEmailRate(draftA, formId)).toBe(false);
  });

  it("records nothing when a request is refused", async () => {
    const before = await db.authAttempt.count({ where: { key: "form-draft-mail:d:" + draftA } });
    expect(await checkDraftEmailRate(draftA, formId)).toBe(false);
    expect(await db.authAttempt.count({ where: { key: "form-draft-mail:d:" + draftA } })).toBe(before);
  });

  it("still allows another draft of the same form", async () => {
    expect(await checkDraftEmailRate(draftB, formId)).toBe(true);
  });

  it("trips the per-form limit across drafts (30 an hour)", async () => {
    const otherForm = "form-many-" + suffix;
    for (let i = 0; i < 30; i++) expect(await checkDraftEmailRate("many-" + i + "-" + suffix, otherForm)).toBe(true);
    expect(await checkDraftEmailRate("many-31-" + suffix, otherForm)).toBe(false);
  }, 120_000);

  it("lets only three of ten simultaneous requests through for one draft", async () => {
    const draft = "parallel-" + suffix;
    const results = await Promise.all(Array.from({ length: 10 }, () => checkDraftEmailRate(draft, "form-parallel-" + suffix)));
    expect(results.filter(Boolean)).toHaveLength(3);
    expect(await db.authAttempt.count({ where: { key: "form-draft-mail:d:" + draft } })).toBe(3);
  });
});

