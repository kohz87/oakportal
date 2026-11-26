import type { PrismaClient } from "@/generated/prisma/client";
import type { VerifyContext } from "./verify-context";
import { scopeModels } from "../../migrate/modules/scope-models";
import type { SourceConnection } from "../../migrate/source/source-connection";

export interface VerifyContextInput {
  source: SourceConnection;
  target: PrismaClient;
  workspaceId: string;
  sourceTenantId: string;
  uploadsDir: string | null;
  sourceEncryptionKey: string | null;
  showMasked?: boolean;
}

// The context the migrator's row logic reads. dryRun is always true and every map starts empty, so nothing is written.
export function buildVerifyContext(input: VerifyContextInput): VerifyContext {
  return {
    ...input,
    showMasked: input.showMasked === true,
    dryRun: true,
    runAt: new Date(),
    copied: new Map(),
    seenUnique: new Map(),
    warnings: [],
    columnCache: new Map(),
    enumCache: new Map(),
    reported: new Set(),
    scope: scopeModels(),
    parentCache: new Map(),
    liveAccountCodes: new Set(),
    codeCounters: new Map(),
  };
}
