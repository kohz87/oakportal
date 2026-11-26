import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { getWorkspaceSettings } from "@/server/workspace-settings/get-workspace-settings";
import { readWorkspaceLogo } from "@/server/workspace-settings/read-workspace-logo";
import { removeWorkspaceLogo } from "@/server/workspace-settings/remove-workspace-logo";
import { saveWorkspaceLogo } from "@/server/workspace-settings/save-workspace-logo";
import { updateWorkspaceFirm } from "@/server/workspace-settings/update-workspace-firm";
import { updateWorkspaceName } from "@/server/workspace-settings/update-workspace-name";
import { makeMembership } from "./helpers/make-membership";
import { makePngBytes } from "./helpers/make-png-bytes";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

const workspaces: string[] = [];

async function tenant(grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace("settings");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("workspace settings", () => {
  it("reads the name, the fixed time zone and no logo for a new workspace", async () => {
    const { ws, ctx } = await tenant([["workspace", "READ"]]);
    const settings = await getWorkspaceSettings(ctx);
    expect(settings).toEqual({ name: ws.name, firmAddress: null, firmUen: null, logoFileId: null, timezone: "Asia/Singapore" });
  });

  it("renames the workspace and audits the change", async () => {
    const { ws, ctx } = await tenant([["workspace", "READ"], ["workspace", "UPDATE"]]);
    await updateWorkspaceName(ctx, { name: "  Kopi Lane Holdings  " });
    const row = await db.workspace.findUniqueOrThrow({ where: { id: ws.id } });
    expect(row.name).toBe("Kopi Lane Holdings");
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "WORKSPACE_RENAMED" } })).toBe(1);
  });

  it("saves the firm address and UEN, audits it, and clears blanks", async () => {
    const { ws, ctx } = await tenant([["workspace", "READ"], ["workspace", "UPDATE"]]);
    await updateWorkspaceFirm(ctx, { firmAddress: " 8 Holland Hill, #12-03, Singapore 278742 ", firmUen: "201812345k" });
    const settings = await getWorkspaceSettings(ctx);
    expect(settings.firmAddress).toBe("8 Holland Hill, #12-03, Singapore 278742");
    expect(settings.firmUen).toBe("201812345K");
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "WORKSPACE_FIRM_UPDATED" } })).toBe(1);
    await updateWorkspaceFirm(ctx, { firmAddress: "8 Holland Hill, #12-03, Singapore 278742", firmUen: "201812345K" });
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "WORKSPACE_FIRM_UPDATED" } })).toBe(1);
    await updateWorkspaceFirm(ctx, { firmAddress: "", firmUen: "" });
    expect(await getWorkspaceSettings(ctx)).toMatchObject({ firmAddress: null, firmUen: null });
  });

  it("refuses a firm change without permission and a UEN with symbols", async () => {
    const reader = await tenant([["workspace", "READ"]]);
    await expect(updateWorkspaceFirm(reader.ctx, { firmAddress: "", firmUen: "" })).rejects.toBeInstanceOf(PermissionError);
    const writer = await tenant([["workspace", "UPDATE"]]);
    await expect(updateWorkspaceFirm(writer.ctx, { firmAddress: "", firmUen: "20$$" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("rejects a name that is too short", async () => {
    const { ctx } = await tenant([["workspace", "UPDATE"]]);
    await expect(updateWorkspaceName(ctx, { name: "K" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("stores a PNG logo, serves it, and removes it", async () => {
    const { ctx } = await tenant([["workspace", "READ"], ["workspace", "UPDATE"]]);
    await saveWorkspaceLogo(ctx, { name: "logo.png", bytes: makePngBytes(40, 40) });
    expect((await getWorkspaceSettings(ctx)).logoFileId).not.toBeNull();
    const logo = await readWorkspaceLogo(ctx);
    expect(logo?.mimeType).toBe("image/png");
    expect(logo?.bytes.byteLength).toBe(33);

    expect(await removeWorkspaceLogo(ctx)).toEqual({ removed: true });
    expect((await getWorkspaceSettings(ctx)).logoFileId).toBeNull();
    expect(await readWorkspaceLogo(ctx)).toBeNull();
  });

  it("refuses a file that is not a PNG or JPEG, whatever its name says", async () => {
    const { ctx } = await tenant([["workspace", "UPDATE"]]);
    const text = new TextEncoder().encode("not an image");
    await expect(saveWorkspaceLogo(ctx, { name: "logo.png", bytes: text })).rejects.toBeInstanceOf(ValidationError);
  });

  it("refuses changes without the workspace update permission and from agents", async () => {
    const { ctx } = await tenant([["workspace", "READ"]]);
    await expect(updateWorkspaceName(ctx, { name: "Kopi Lane" })).rejects.toBeInstanceOf(PermissionError);
    const agent: Ctx = { ...ctx, actor: "agent", channel: "mcp" };
    await expect(removeWorkspaceLogo(agent)).rejects.toBeInstanceOf(PermissionError);
  });
});
