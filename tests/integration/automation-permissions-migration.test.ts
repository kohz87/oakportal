import "./load-test-env";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PERMISSION_RESOURCES } from "@/lib/permissions/resources";
import { expandGrants } from "../../prisma/seed-data/expand-grants";
import { ROLE_SEEDS, upsertRoles } from "../../prisma/seed-data/roles";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeWorkspace } from "./helpers/make-workspace";

// A workspace that already exists gets a new permission resource only through a migration: the seed is not run on an update.
// The migrations have no workspace filter, so each test runs them in a transaction that is always rolled back.

// The resources every install was created with. Do NOT add to this list: a new resource needs a migration that inserts
// into "RolePermission" for the existing system roles and Auditor. The first installs had 29.
const FIRST_RESOURCES: readonly string[] = [
  "companies", "contacts", "communication", "acra", "tasks", "deadlines", "services", "pipelines", "vault", "generation",
  "esigning", "forms", "intake", "billing", "fx", "coa", "users", "roles", "catalog", "rules", "calendar", "templates",
  "partials", "connectors", "mcp", "backup", "audit", "bin", "workspace",
];
const MIGRATIONS = join(process.cwd(), "prisma", "migrations");
const sqlOf = (name: string) => readFileSync(join(MIGRATIONS, name, "migration.sql"), "utf8");
// The system roles, and Auditor: its seed grants are worked out over every resource, so a new resource reaches it on new installs.
const GUARDED_SEEDS = ROLE_SEEDS.filter((seed) => seed.isSystem || seed.name === "Auditor");

let workspaceId: string;
let roleIds: Map<string, string>;
let customRoleId: string;

beforeAll(async () => {
  const workspace = await makeWorkspace("au-perm");
  workspaceId = workspace.id;
  roleIds = await upsertRoles(db, new Map([["au-perm", workspaceId]]));
  customRoleId = (await makeRole(workspaceId, [["companies", "READ"]])).id;
}, 120_000);

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

async function rolledBack(run: (tx: Prisma.TransactionClient) => Promise<void>): Promise<void> {
  const undo = new Error("roll back");
  await db
    .$transaction(
      async (tx) => {
        // No role may be deleted by another test file while the migration inserts rows for every system role.
        await tx.$executeRawUnsafe('LOCK TABLE "Role" IN SHARE MODE');
        await run(tx);
        throw undo;
      },
      { timeout: 60_000, maxWait: 30_000 },
    )
    .catch((err: unknown) => {
      if (err !== undo) throw err;
    });
}

async function grantsOf(tx: Prisma.TransactionClient, roleId: string, resources: readonly string[]): Promise<string[]> {
  const rows = await tx.rolePermission.findMany({ where: { roleId, resource: { in: [...resources] } } });
  return rows.map((row) => row.resource + "|" + row.action).sort();
}

const seedGrants = (grants: (typeof ROLE_SEEDS)[number]["grants"], resources: readonly string[]) =>
  expandGrants(grants.filter(([resource]) => resources.includes(resource)));

async function removeFromWorkspace(tx: Prisma.TransactionClient, resources: readonly string[]): Promise<void> {
  await tx.rolePermission.deleteMany({ where: { role: { workspaceId }, resource: { in: [...resources] } } });
}

describe("automations permissions migration", () => {
  it("gives the system roles and Auditor their seed's actions, no other role any, and changes nothing the second time", async () => {
    await rolledBack(async (tx) => {
      await removeFromWorkspace(tx, ["automations"]);
      const sql = sqlOf("20261221130000_automations_permissions");
      await tx.$executeRawUnsafe(sql);

      for (const seed of ROLE_SEEDS) {
        const expected = seed.isSystem || seed.name === "Auditor" ? seedGrants(seed.grants, ["automations"]) : [];
        expect(await grantsOf(tx, roleIds.get("au-perm:" + seed.name)!, ["automations"]), seed.name).toEqual(expected);
      }
      expect(await grantsOf(tx, customRoleId, PERMISSION_RESOURCES)).toEqual(["companies|READ"]);

      expect(await tx.$executeRawUnsafe(sql)).toBe(0);
    });
  }, 120_000);

  it("leaves an Auditor that already has automations rows as it is", async () => {
    await rolledBack(async (tx) => {
      await removeFromWorkspace(tx, ["automations"]);
      const auditorId = roleIds.get("au-perm:Auditor")!;
      await tx.rolePermission.create({ data: { roleId: auditorId, resource: "automations", action: "CREATE" } });
      await tx.$executeRawUnsafe(sqlOf("20261221130000_automations_permissions"));
      expect(await grantsOf(tx, auditorId, ["automations"])).toEqual(["automations|CREATE"]);
    });
  }, 120_000);

  it("brings every resource added after the first installs to the existing system roles and Auditor", async () => {
    expect(FIRST_RESOURCES).toHaveLength(29);
    const added = PERMISSION_RESOURCES.filter((resource) => !FIRST_RESOURCES.includes(resource));
    const migrations = readdirSync(MIGRATIONS, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
      .filter((name) => sqlOf(name).includes('INSERT INTO "RolePermission"'));
    // They are run again here, so they must be data only and safe to run twice.
    for (const name of migrations) {
      expect(sqlOf(name), name).toContain("ON CONFLICT");
      expect(sqlOf(name), name).not.toMatch(/^\s*(CREATE|ALTER|DROP)\b/im);
    }
    await rolledBack(async (tx) => {
      await removeFromWorkspace(tx, added);
      for (const name of migrations) await tx.$executeRawUnsafe(sqlOf(name));
      for (const seed of GUARDED_SEEDS) {
        expect(await grantsOf(tx, roleIds.get("au-perm:" + seed.name)!, added), seed.name).toEqual(seedGrants(seed.grants, added));
      }
    });
  }, 120_000);
});
