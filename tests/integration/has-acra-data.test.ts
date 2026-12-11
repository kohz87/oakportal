import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { hasAcraData } from "@/server/acra/has-acra-data";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const workspaces: string[] = [];

async function tenant(label: string, grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace(label);
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

function acraRow(workspaceId: string) {
  return db.acraEntity.create({
    data: { workspaceId, uen: "202699400K", entityName: "Kopi Lane Holdings", entityStatus: "Live", entityType: "LC", dataAsOf: "2026-11-27" },
  });
}

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("hasAcraData", () => {
  it("is false until the workspace holds an ACRA row, then true", async () => {
    const { ctx, ws } = await tenant("acra-has-data", [["acra", "READ"]]);
    expect(await hasAcraData(ctx)).toBe(false);
    await acraRow(ws.id);
    expect(await hasAcraData(ctx)).toBe(true);
  });

  it("ignores ACRA rows held by another workspace", async () => {
    const { ctx } = await tenant("acra-has-data-scope", [["acra", "READ"]]);
    const other = await makeWorkspace("acra-has-data-other");
    workspaces.push(other.id);
    await acraRow(other.id);
    expect(await hasAcraData(ctx)).toBe(false);
  });

  it("refuses a person without acra:read", async () => {
    const { ctx } = await tenant("acra-has-data-denied", [["companies", "READ"]]);
    await expect(hasAcraData(ctx)).rejects.toBeInstanceOf(PermissionError);
  });
});
