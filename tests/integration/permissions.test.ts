import "./load-test-env";
import { describe, expect, it } from "vitest";
import { hasPermission } from "@/lib/permissions/has-permission";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { requirePermission } from "@/lib/permissions/require-permission";
import { PermissionError } from "@/lib/errors";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

describe("permission resources", () => {
  it("lists the 29 resources", () => {
    expect(PERMISSION_RESOURCES).toHaveLength(29);
    expect(PERMISSION_RESOURCES).toContain("workspace");
  });
});

describe("requirePermission and hasPermission", () => {
  it("grants what the role holds and denies the rest", async () => {
    const ws = await makeWorkspace("perm");
    const role = await makeRole(ws.id, [["companies", "READ"]]);
    const user = await makeUser();
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);

    await expect(requirePermission(ctx, "companies", "read")).resolves.toBeUndefined();
    await expect(hasPermission(ctx, "companies", "READ")).resolves.toBe(true);
    await expect(hasPermission(ctx, "companies", "delete")).resolves.toBe(false);
    await expect(hasPermission(ctx, "users", "read")).resolves.toBe(false);
    await expect(requirePermission(ctx, "companies", "delete")).rejects.toBeInstanceOf(PermissionError);
  });

  it("denies a role id that belongs to another workspace", async () => {
    const wsA = await makeWorkspace("perm-a");
    const wsB = await makeWorkspace("perm-b");
    const roleA = await makeRole(wsA.id);
    const roleB = await makeRole(wsB.id, [["companies", "READ"]]);
    const user = await makeUser();
    await makeMembership(user.id, wsA.id, roleA.id);
    const crossCtx = personCtx(user.id, wsA.id, roleB.id);

    await expect(hasPermission(crossCtx, "companies", "read")).resolves.toBe(false);
    await expect(requirePermission(crossCtx, "companies", "read")).rejects.toBeInstanceOf(PermissionError);
  });
});
