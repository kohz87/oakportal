import type { Prisma } from "@/generated/prisma/client";

// Either the db client or a transaction client can write sessions.
export type SessionClient = Pick<Prisma.TransactionClient, "session">;
