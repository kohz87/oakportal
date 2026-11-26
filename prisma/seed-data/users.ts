import { compare, hash } from "bcryptjs";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { UserStatus } from "../../src/generated/prisma/client";
import type { RoleName } from "./roles";

// bcrypt cost 12, the same as the app's password hashing.
const BCRYPT_COST = 12;

export interface MembershipSeed {
  workspaceSlug: string;
  roleName: RoleName;
}

export interface UserSeed {
  email: string;
  name: string;
  memberships: readonly MembershipSeed[];
}

// Made-up people for the demo data.
export const USER_SEEDS: readonly UserSeed[] = [
  {
    email: "meiling.tan@oaktree.example",
    name: "Mei Ling Tan",
    memberships: [
      { workspaceSlug: "oaktree", roleName: "Admin" },
      { workspaceSlug: "demo", roleName: "Admin" },
    ],
  },
  {
    email: "arjun.nair@oaktree.example",
    name: "Arjun Nair",
    memberships: [{ workspaceSlug: "oaktree", roleName: "Manager" }],
  },
  {
    email: "daniel.koh@oaktree.example",
    name: "Daniel Koh",
    memberships: [{ workspaceSlug: "oaktree", roleName: "Staff" }],
  },
];

// Upserts users by email and their memberships by (user, workspace).
// The password hash is rewritten only when SEED_PASSWORD no longer matches, so a second run changes nothing.
export async function upsertUsers(
  db: PrismaClient,
  seedPassword: string,
  workspaceIds: ReadonlyMap<string, string>,
  roleIds: ReadonlyMap<string, string>,
): Promise<void> {
  for (const seed of USER_SEEDS) {
    const passwordHash = await passwordHashFor(db, seed.email, seedPassword);
    const user = await db.user.upsert({
      where: { email: seed.email },
      create: {
        email: seed.email,
        name: seed.name,
        passwordHash,
        status: UserStatus.ACTIVE,
        mustChangePassword: false,
      },
      update: {
        name: seed.name,
        passwordHash,
        status: UserStatus.ACTIVE,
        mustChangePassword: false,
      },
    });

    for (const membership of seed.memberships) {
      const workspaceId = requireId(workspaceIds, membership.workspaceSlug, "workspace");
      const roleId = requireId(roleIds, `${membership.workspaceSlug}:${membership.roleName}`, "role");
      await db.membership.upsert({
        where: { userId_workspaceId: { userId: user.id, workspaceId } },
        create: { userId: user.id, workspaceId, roleId },
        update: { roleId },
      });
    }
  }
}

// Returns the existing hash when it already matches the password, otherwise a new hash.
async function passwordHashFor(db: PrismaClient, email: string, password: string): Promise<string> {
  const existing = await db.user.findUnique({ where: { email }, select: { passwordHash: true } });
  if (existing && (await compare(password, existing.passwordHash))) {
    return existing.passwordHash;
  }
  return hash(password, BCRYPT_COST);
}

function requireId(map: ReadonlyMap<string, string>, key: string, kind: string): string {
  const id = map.get(key);
  if (!id) throw new Error(`Seed bug: no ${kind} id for "${key}"`);
  return id;
}
