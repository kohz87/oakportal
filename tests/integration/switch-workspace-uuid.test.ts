import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { workspaceIdSchema } from "@/app/(staff)/actions/workspace-id-schema";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { switchWorkspace } from "@/lib/workspace/switch-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeUser } from "./helpers/make-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

const uuidId = randomUUID();
let memberId = "";
let outsiderId = "";
let memberSession = "";
let outsiderSession = "";

beforeAll(async () => {
  const suffix = uniqueSuffix();
  await db.workspace.create({ data: { id: uuidId, name: "Harbourline Logistics " + suffix, slug: "test-uuid-" + suffix } });
  const role = await db.role.create({ data: { workspaceId: uuidId, name: "Staff " + suffix, description: "Test", isSystem: false }, select: { id: true } });
  memberId = (await makeUser({ name: "Mei Ling Tan" })).id;
  outsiderId = (await makeUser({ name: "Marcus Lim" })).id;
  await makeMembership(memberId, uuidId, role.id);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  memberSession = (await db.session.create({ data: { userId: memberId, workspaceId: uuidId, expiresAt } })).id;
  outsiderSession = (await db.session.create({ data: { userId: outsiderId, workspaceId: uuidId, expiresAt } })).id;
});

afterAll(async () => {
  await db.session.deleteMany({ where: { id: { in: [memberSession, outsiderSession] } } });
  await db.membership.deleteMany({ where: { workspaceId: uuidId } });
  await deleteTestWorkspace(db, uuidId);
});

describe("switching to a workspace whose id is a UUID", () => {
  it("accepts cuid and UUID ids and refuses anything else", () => {
    expect(workspaceIdSchema.safeParse(uuidId).success).toBe(true);
    expect(workspaceIdSchema.safeParse("cm1abc23def456").success).toBe(true);
    expect(workspaceIdSchema.safeParse("../etc").success).toBe(false);
    expect(workspaceIdSchema.safeParse("").success).toBe(false);
    expect(workspaceIdSchema.safeParse("a".repeat(65)).success).toBe(false);
  });

  it("lets a member switch to it", async () => {
    const ctx = await switchWorkspace({ userId: memberId, sessionId: memberSession, targetWorkspaceId: uuidId, viaMicrosoft: false });
    expect(ctx.workspaceId).toBe(uuidId);
  });

  it("refuses a non-member with a permission error", async () => {
    await expect(switchWorkspace({ userId: outsiderId, sessionId: outsiderSession, targetWorkspaceId: uuidId, viaMicrosoft: false })).rejects.toBeInstanceOf(PermissionError);
  });
});
