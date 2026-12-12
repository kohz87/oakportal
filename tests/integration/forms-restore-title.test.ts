import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { createForm } from "@/server/forms/create-form";
import { restoreForm } from "@/server/recycle-bin/restore-form";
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
];

let workspaceId: string;
let ctx: Ctx;
let binnedId: string;
let sameNameId: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("forms-restore-title");
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  workspaceId = ws.id;
  ctx = personCtx(user.id, ws.id, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("restoring a form from the bin", () => {
  it("refuses when a live form now has the same name, and leaves the form in the bin", async () => {
    const binned = await createForm(ctx, { title: "Annual return" });
    binnedId = binned.id;
    await db.form.update({ where: { id: binnedId }, data: { deletedAt: new Date() } });
    const same = await createForm(ctx, { title: "annual return " });
    sameNameId = same.id;

    const attempt = restoreForm(ctx, { id: binnedId });
    await expect(attempt).rejects.toThrow(ValidationError);
    await expect(attempt).rejects.toThrow(/Rename that form first/);

    const row = await db.form.findUniqueOrThrow({ where: { id: binnedId } });
    expect(row.deletedAt).not.toBeNull();
    const audits = await db.auditLog.count({ where: { workspaceId, action: "FORM_RESTORED", resourceId: binnedId } });
    expect(audits).toBe(0);
  });

  it("restores once the live form has a different name", async () => {
    await db.form.update({ where: { id: sameNameId }, data: { title: "Annual return 2026 (renamed)" } });

    await expect(restoreForm(ctx, { id: binnedId })).resolves.toEqual({ id: binnedId });
    const row = await db.form.findUniqueOrThrow({ where: { id: binnedId } });
    expect(row.deletedAt).toBeNull();
  });
});
