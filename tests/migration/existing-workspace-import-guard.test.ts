import { describe, expect, it } from "vitest";
import type { PrismaClient } from "../../src/generated/prisma/client";
import type { MigrationContext } from "../../scripts/migration/migrate/context/types";
import { refuseUnauthorisedWorkspaces } from "../../scripts/migration/migrate/import/refuse-unauthorised-workspaces";
import { migrateMemberships } from "../../scripts/migration/migrate/modules/identity/migrate-memberships";
import { SOURCE_IDENTITY } from "../../scripts/migration/migrate/source-map/source-identity";
import { overwriteNotice } from "../../src/app/(staff)/setup/backup/import/_lib/overwrite-notice";

// H7: an import never adds people to a workspace that was already in Oakportal, and only an active Admin of it may import into it.
function fakeCtx(existed: boolean | undefined, creates: unknown[], present = false): MigrationContext {
  const ura = SOURCE_IDENTITY.UserRoleAssignment;
  const role = SOURCE_IDENTITY.Role;
  const source = {
    readTable: async (q: { table: string }) => {
      if (q.table === ura.table) return [{ [ura.cols.id]: "a1", [ura.cols.userId]: "u-mei", [ura.cols.roleId]: "r1", [ura.cols.companyId]: null }];
      if (q.table === role.table) return [{ [role.cols.id]: "r1", [role.cols.name]: "Admin" }];
      return [];
    },
  };
  const target = {
    role: { findFirst: async () => ({ id: "role-admin" }) },
    membership: { findFirst: async () => (present ? { id: "m1" } : null), create: async (a: unknown) => void creates.push(a) },
  };
  return {
    source,
    target,
    workspaceId: "ws-kopi",
    sourceTenantId: "t1",
    dryRun: false,
    workspaceExisted: existed,
    copied: new Map([["User", new Map([["u-mei", "user-mei"]])]]),
    warnings: [],
  } as unknown as MigrationContext;
}

describe("memberships of a re-run into an existing workspace", () => {
  it("creates none, and lists the people in the report", async () => {
    const creates: unknown[] = [];
    const ctx = fakeCtx(true, creates);
    const result = await migrateMemberships(ctx);
    expect(creates).toEqual([]);
    expect(result.written).toBe(0);
    expect(result.skipped).toBe(1);
    expect(ctx.warnings.some((w) => w.message.includes("u-mei") && w.message.includes("already exists"))).toBe(true);
  });

  it("counts a member who is already there as written and lists no one", async () => {
    const creates: unknown[] = [];
    const ctx = fakeCtx(true, creates, true);
    const result = await migrateMemberships(ctx);
    expect(creates).toEqual([]);
    expect(result.written).toBe(1);
    expect(result.skipped).toBe(0);
    expect(ctx.warnings).toEqual([]);
  });

  it("still creates them in a workspace made by this run", async () => {
    const creates: unknown[] = [];
    await migrateMemberships(fakeCtx(false, creates));
    expect(creates).toHaveLength(1);
  });
});

describe("refuseUnauthorisedWorkspaces", () => {
  const tenants = [
    { id: "t-kopi", name: "Kopi Lane Holdings", slug: "kopi-lane" },
    { id: "t-new", name: "Harbourline Logistics", slug: "harbourline" },
  ];
  const target = {
    workspace: { findFirst: async (a: { where: { OR: { slug?: string }[] } }) => (a.where.OR.some((o) => o.slug === "kopi-lane") ? { id: "ws-kopi" } : null) },
  } as unknown as PrismaClient;

  it("refuses an existing workspace the importer is not an Admin of, and ignores new ones", async () => {
    const asked: string[] = [];
    const blockers = await refuseUnauthorisedWorkspaces(target, tenants, async (id) => (asked.push(id), false));
    expect(asked).toEqual(["ws-kopi"]);
    expect(blockers).toHaveLength(1);
    expect(blockers[0]).toContain("Kopi Lane Holdings");
  });

  it("passes when the importer is an Admin", async () => {
    expect(await refuseUnauthorisedWorkspaces(target, tenants, async () => true)).toEqual([]);
  });
});

describe("overwrite notice", () => {
  it("says no one is added to an existing workspace", () => {
    expect(overwriteNotice(["Kopi Lane Holdings"])).toContain("No one is added to or put back into an existing workspace");
  });
});
