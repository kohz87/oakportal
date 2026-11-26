// Identity admin — raw client sanctioned by CONTRACTS §2 (pending)
import type { Prisma } from "@/generated/prisma/client";

// The raw identity tables a service touches. Either the db client or a transaction client satisfies it.
export type IdentityClient = Pick<
  Prisma.TransactionClient,
  "user" | "membership" | "role" | "rolePermission" | "session" | "passwordResetToken" | "workspace"
>;
