import type { Prisma } from "../../../src/generated/prisma/client";
import { UserStatus } from "../../../src/generated/prisma/client";

export interface NewAdminUser {
  email: string;
  name: string;
  passwordHash: string;
}

// The account is ACTIVE and must change its password at the first sign-in. The first hash also goes into the history.
export async function createAdminUser(tx: Prisma.TransactionClient, input: NewAdminUser): Promise<string> {
  const user = await tx.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash: input.passwordHash,
      status: UserStatus.ACTIVE,
      mustChangePassword: true,
      passwordHistory: { create: { hash: input.passwordHash } },
    },
    select: { id: true },
  });
  return user.id;
}
