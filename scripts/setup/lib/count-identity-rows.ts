import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { IdentityCounts } from "./first-admin-types";

export async function countIdentityRows(db: PrismaClient): Promise<IdentityCounts> {
  const [users, workspaces] = await Promise.all([db.user.count(), db.workspace.count()]);
  return { users, workspaces };
}
