import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { purgeForms } from "@/server/recycle-bin/purge-forms";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// A form that an automation names can still be removed from the recycle bin for good.
let workspaceId = "";
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("purging a form that an automation names", () => {
  it("removes the form, and pauses the automation with no form", async () => {
    const fx = await makeResponseFixture("au-purge", [["bin", "DELETE"]]);
    workspaceId = fx.workspaceId;
    const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.form.update({ where: { id: fx.formId }, data: { deletedAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000) } });

    expect(await purgeForms(fx.staff.ctx, new Date())).toEqual({ purged: 1, skipped: 0 });
    const after = await db.automation.findFirstOrThrow({ where: { id: automation.id } });
    expect([after.status, after.formId, after.pausedReason]).toEqual(["PAUSED", null, "Its form was removed from the recycle bin"]);
    expect(await db.auditLog.count({ where: { workspaceId, action: "AUTOMATION_PAUSED" } })).toBe(1);
  });
});
