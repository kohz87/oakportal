import type { Prisma } from "@/generated/prisma/client";

// The raw client or a transaction of it. Import records are install-wide, so they are read and written here only.
export type ImportDb = Prisma.TransactionClient;
