import type { PrismaClient } from "@/generated/prisma/client";
import { scopeModels } from "../modules/scope-models";
import type { SourceFilesPort, SourcePort } from "../source/source-port";
import type { MigrationContext } from "./types";

export interface MigrationContextInput {
  source: SourcePort;
  files: SourceFilesPort | null;
  target: PrismaClient;
  workspaceId: string;
  sourceTenantId: string;
  dryRun: boolean;
  workspaceExisted?: boolean;
}

// A fresh context for one workspace: every map starts empty, so nothing leaks from one workspace into the next.
export function buildMigrationContext(input: MigrationContextInput): MigrationContext {
  return {
    ...input,
    runAt: new Date(),
    copied: new Map(),
    seenUnique: new Map(),
    warnings: [],
    lateLinks: [],
    newColumns: new Set(),
    columnCache: new Map(),
    enumCache: new Map(),
    reported: new Set(),
    scope: scopeModels(),
    parentCache: new Map(),
    liveAccountCodes: new Set(),
    codeCounters: new Map(),
  };
}
