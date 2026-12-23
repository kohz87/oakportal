import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { listDeletedItems } from "@/server/recycle-bin/list-deleted-items";
import { purgeDocumentTemplates } from "@/server/recycle-bin/purge-document-templates";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import { storeWordTemplate } from "./helpers/store-word-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, PermissionAction][] = [["templates", "CREATE"], ["templates", "READ"], ["templates", "UPDATE"], ["automations", "READ"], ["bin", "READ"], ["bin", "DELETE"]];
const LONG_AGO = new Date("2026-01-01T00:00:00Z");

describe("a Word template in the recycle bin after its Oakportal version took its place", () => {
  const created: string[] = [];
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("is left by the nightly clean-up, shown as such, and deleted only by a person", async () => {
    const user = await makeVaultUser("bin-word", GRANTS);
    created.push(user.workspaceId);
    const press = async (id: string) => switchTemplate(user.ctx, { templateId: id, stamp: (await planTemplateSwitch(user.ctx, id)).plan.stamp });
    const [replaced, wentBack, never] = [await storeWordTemplate(user), await storeWordTemplate(user), await storeWordTemplate(user)];
    const made = await convertWordTemplate(user.ctx, replaced.id);
    await press(made.id);
    await press((await convertWordTemplate(user.ctx, wentBack.id)).id);
    await press(wentBack.id);
    const bin = (ids: string[]) => db.documentTemplate.updateMany({ where: { id: { in: ids } }, data: { deletedAt: LONG_AGO } });
    await bin([replaced.id, wentBack.id, never.id]);

    const items = (await listDeletedItems(user.ctx)).items;
    expect(items.find((one) => one.id === replaced.id)).toMatchObject({ replacedWord: true, detail: expect.stringContaining("stays here until somebody deletes it") });
    expect(items.filter((one) => one.id !== replaced.id).map((one) => one.replacedWord)).toEqual([undefined, undefined]);

    const nightly = () => purgeDocumentTemplates(makeSystemCtx(user.workspaceId, "Recycle bin purge", ["bin:delete"]), new Date());
    const left = async () => (await db.documentTemplate.findMany({ where: { id: { in: [replaced.id, wentBack.id, never.id] } } })).map((one) => one.id);
    expect(await nightly()).toEqual({ purged: 2, skipped: 0 });
    expect(await left()).toEqual([replaced.id]);
    // Also when the version that replaced it is gone for good, and its record with it.
    await bin([made.id]);
    expect(await nightly()).toEqual({ purged: 1, skipped: 0 });
    expect(await nightly()).toEqual({ purged: 0, skipped: 0 });
    expect(await left()).toEqual([replaced.id]);

    expect(await purgeDocumentTemplates(user.ctx, new Date())).toEqual({ purged: 1, skipped: 0 });
    expect(await left()).toEqual([]);
  });
});
