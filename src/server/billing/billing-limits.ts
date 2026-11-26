// Bounds shared by the billing screens and services.
export const BILLING_BULK_LIMIT = 500;

// The nightly generation runs a whole workspace in one transaction, so it gets more than Prisma's 5 second default.
export const GENERATION_TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 120_000 } as const;
