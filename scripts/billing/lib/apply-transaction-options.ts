// The repair reads and cancels every repeated charge of a workspace in one transaction, which can outlast Prisma's 5 second default.
export const APPLY_TRANSACTION_OPTIONS = { timeout: 60_000, maxWait: 10_000 } as const;
