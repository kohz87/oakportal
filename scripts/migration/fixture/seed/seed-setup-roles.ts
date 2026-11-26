import type { Client } from "pg";
import { hashFixturePassword } from "../lib/hash-fixture-password";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";

/**
 * A custom role with grants that need translating (manage overlapping read, export, and one resource Oakportal does not have),
 * a member who holds it, and a second tenant that must not be copied.
 */
export async function seedSetupRoles(client: Client): Promise<void> {
  await insertRows(client, "tenants", [{
    id: "fx_tenant_02", name: "Other Firm (fixture, must not be copied)", slug: "other-fixture", status: "ACTIVE",
    contactEmail: "office@other.fixture.example", contactPhone: "+65 6000 0001",
    maxUsers: 5, maxCompanies: 5, maxStorageMb: 1024, createdAt: NOW, updatedAt: NOW, activatedAt: NOW,
  }]);

  const role = fxid("role", 4);
  await insertRows(client, "roles", [{
    id: role, tenantId: TENANT_ID, name: "Filings Reviewer", description: "Reads company data and manages e-signing (fixture)",
    isSystem: false, systemRoleType: null, createdAt: NOW, updatedAt: NOW,
  }]);
  const extra: [string, string][] = [["esigning", "manage"], ["document", "export"], ["contract", "read"]];
  await insertRows(client, "permissions", extra.map(([resource, action], i) => ({
    id: fxid("perm", 16 + i), resource, action, description: `${action} ${resource}`,
  })));
  // company:read (1), esigning:read (12), esigning:manage (16), document:export (17), contract:read (18).
  await insertRows(client, "role_permissions", [1, 12, 16, 17, 18].map((p, i) => ({
    id: fxid("rp", 90 + i), roleId: role, permissionId: fxid("perm", p), createdAt: NOW,
  })));

  await insertRows(client, "users", [{
    id: fxid("user", 4), email: "jasmine.lim@fixture.example", passwordHash: await hashFixturePassword(),
    firstName: "Jasmine", lastName: "Lim", isActive: true, mustChangePassword: false, tenantId: TENANT_ID,
    createdAt: NOW, updatedAt: NOW,
  }]);
  await insertRows(client, "user_role_assignments", [{
    id: fxid("ura", 4), userId: fxid("user", 4), roleId: role, companyId: null, createdAt: NOW,
  }]);
}
