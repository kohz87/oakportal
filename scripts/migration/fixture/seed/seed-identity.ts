import type { Client } from "pg";
import { hashFixturePassword } from "../lib/hash-fixture-password";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";

const PERMISSIONS: [string, string][] = [
  ["company", "read"], ["company", "create"], ["company", "update"],
  ["contact", "read"], ["contact", "update"],
  ["vault", "read"], ["vault", "update"],
  ["billing", "read"], ["billing", "create"],
  ["forms", "read"], ["forms", "approve"],
  ["esigning", "read"], ["esigning", "create"],
  ["audit", "read"], ["roles", "read"],
];

/** Tenant, roles, permissions, made-up staff users and their role links. */
export async function seedIdentity(client: Client): Promise<void> {
  await insertRows(client, "tenants", [{
    id: TENANT_ID, name: "Juniper Corporate Services (fixture)", slug: "juniper-fixture", status: "ACTIVE",
    contactEmail: "office@fixture.example", contactPhone: "+65 6000 0000",
    maxUsers: 50, maxCompanies: 100, maxStorageMb: 10240, createdAt: NOW, updatedAt: NOW, activatedAt: NOW,
  }]);

  const roles = [
    { id: fxid("role", 1), name: "Admin", isSystem: true, systemRoleType: "ADMIN" },
    { id: fxid("role", 2), name: "Manager", isSystem: true, systemRoleType: "MANAGER" },
    { id: fxid("role", 3), name: "Staff", isSystem: true, systemRoleType: "STAFF" },
  ];
  await insertRows(client, "roles", roles.map((r) => ({
    id: r.id, tenantId: TENANT_ID, name: r.name, description: `${r.name} role (fixture)`,
    isSystem: r.isSystem, systemRoleType: r.systemRoleType, createdAt: NOW, updatedAt: NOW,
  })));

  await insertRows(client, "permissions", PERMISSIONS.map(([resource, action], i) => ({
    id: fxid("perm", i + 1), resource, action, description: `${action} ${resource}`,
  })));

  const grants: Row[] = [];
  PERMISSIONS.forEach(([resource, action], i) => {
    const permId = fxid("perm", i + 1);
    const admin = roles[0].id;
    const manager = roles[1].id;
    const staff = roles[2].id;
    const pairs: string[] = [admin];
    if (resource !== "roles") pairs.push(manager);
    if (action === "read" || (resource === "company" && action !== "read")) pairs.push(staff);
    for (const roleId of pairs) {
      grants.push({ id: fxid("rp", grants.length + 1), roleId, permissionId: permId, createdAt: NOW });
    }
  });
  await insertRows(client, "role_permissions", grants);

  const passwordHash = await hashFixturePassword();
  const users = [
    { n: 1, email: "hazel.goh@fixture.example", firstName: "Hazel", lastName: "Goh", role: 0 },
    { n: 2, email: "ravi.pillai@fixture.example", firstName: "Ravi", lastName: "Pillai", role: 1 },
    { n: 3, email: "nur.aisyah@fixture.example", firstName: "Nur", lastName: "Aisyah", role: 2 },
  ];
  await insertRows(client, "users", users.map((u) => ({
    id: fxid("user", u.n), email: u.email, passwordHash, firstName: u.firstName, lastName: u.lastName,
    isActive: true, mustChangePassword: false, tenantId: TENANT_ID, createdAt: NOW, updatedAt: NOW,
  })));
  await insertRows(client, "user_role_assignments", users.map((u) => ({
    id: fxid("ura", u.n), userId: fxid("user", u.n), roleId: roles[u.role].id, companyId: null, createdAt: NOW,
  })));
}
