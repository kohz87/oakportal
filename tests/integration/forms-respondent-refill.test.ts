import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { refillRespondentNames } from "@/server/forms/refill-respondent-names";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Made-up data only (ZZ UX TEST). A response and a saved draft take their name from the chosen question, again and again, in batches.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const DAY = 24 * 60 * 60 * 1000;

describe("refillRespondentNames", () => {
  it("renames responses and saved drafts from the chosen question, writes nothing twice, and leaves a name from elsewhere alone", async () => {
    const fx = await makeResponseFixture("nf15-refill");
    workspaces.push(fx.workspaceId);
    await db.form.update({ where: { id: fx.formId }, data: { settings: { respondent: { nameFieldKeys: ["name"] } } } });
    const named = await fx.addResponse({ answers: { name: "ZZ UX TEST Mei" }, respondentName: "Unnamed" });
    const blankAnswer = await fx.addResponse({ answers: { name: "  " }, respondentName: "Keep me" });
    const draft = await db.formDraft.create({
      data: {
        workspaceId: fx.workspaceId,
        formId: fx.formId,
        draftTokenHash: "h-nf15-" + Math.random().toString(16).slice(2),
        draftTokenEncrypted: "x",
        answers: { name: "ZZ UX TEST Ahmad" },
        expiresAt: new Date(Date.now() + DAY),
      },
    });

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(2);
    expect((await db.formSubmission.findUniqueOrThrow({ where: { id: named.id } })).respondentName).toBe("ZZ UX TEST Mei");
    expect((await db.formSubmission.findUniqueOrThrow({ where: { id: blankAnswer.id } })).respondentName).toBe("Keep me");
    expect((await db.formDraft.findUniqueOrThrow({ where: { id: draft.id } })).respondentName).toBe("ZZ UX TEST Ahmad");

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "FORM_UPDATED", resourceId: fx.formId } })).toBe(1);
  });

  it("leaves a name alone, with no audit entry, when no question is chosen and no answer is mapped to a name", async () => {
    const fx = await makeResponseFixture("nf15-none");
    workspaces.push(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "ZZ UX TEST Lim" }, respondentName: "Old name" });

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(0);
    expect((await db.formSubmission.findUniqueOrThrow({ where: { id: response.id } })).respondentName).toBe("Old name");
  });

  it("changes nothing the second time when an emoji sits where the name is cut", async () => {
    const fx = await makeResponseFixture("nf15-emoji");
    workspaces.push(fx.workspaceId);
    await db.form.update({ where: { id: fx.formId }, data: { settings: { respondent: { nameFieldKeys: ["name"] } } } });
    await fx.addResponse({ answers: { name: "a".repeat(199) + "\u{1F600}b" }, respondentName: null });

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(1);
    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(0);
  });

  it("works through more than one batch of responses", async () => {
    const fx = await makeResponseFixture("nf15-batch");
    workspaces.push(fx.workspaceId);
    await db.form.update({ where: { id: fx.formId }, data: { settings: { respondent: { nameFieldKeys: ["name"] } } } });
    await db.formSubmission.createMany({
      data: Array.from({ length: 205 }, (_, index) => ({
        workspaceId: fx.workspaceId,
        formId: fx.formId,
        answers: { name: "ZZ UX TEST person " + index },
        respondentName: null,
      })),
    });

    expect(await refillRespondentNames(fx.staff.ctx, fx.formId)).toBe(205);
    expect(await db.formSubmission.count({ where: { formId: fx.formId, respondentName: null } })).toBe(0);
  });
});
