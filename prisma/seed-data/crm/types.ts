import type { PrismaClient } from "../../../src/generated/prisma/client";

// Raw seed client. Seed functions take the workspace id explicitly, so they never depend on a ctx.
export type SeedDb = PrismaClient;

// Made-up user names (as the mockup shows them) mapped to their user ids.
export type SeedUserIds = ReadonlyMap<string, string>;
