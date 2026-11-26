import type { PrismaClient } from "@/generated/prisma/client";
import type { SourceConnection } from "../source/source-connection";
import type { TargetColumn } from "../engine/target-columns";

export interface MigrationWarning {
  module: string;
  table: string;
  sourceId: string | null;
  message: string;
}

export interface TableCounts {
  read: number;
  written: number;
  skipped: number;
  // Skipped rows counted by reason, so the report says why.
  reasons: Record<string, number>;
  // Rows put in the recycle bin because Oakcloud had them soft-deleted (S3): how many, and the original deletion times
  // they had in Oakcloud (earliest and latest, ISO).
  binned?: { count: number; earliest: string; latest: string };
}

export interface ModuleResult {
  module: string;
  read: number;
  written: number;
  skipped: number;
  warnings: MigrationWarning[];
  tables: Record<string, TableCounts>;
}

// Everything a module needs. The target is the Oakportal database through the app client.
export interface MigrationContext {
  source: SourceConnection;
  target: PrismaClient;
  workspaceId: string;
  sourceTenantId: string;
  dryRun: boolean;
  // When this run started. Rows that were soft-deleted in Oakcloud are put in the recycle bin with this time (S3).
  runAt: Date;
  uploadsDir: string | null;
  // Oakcloud's ENCRYPTION_KEY (SOURCE_ENCRYPTION_KEY), used only to decrypt connector secrets. Null: connectors are not migrated.
  sourceEncryptionKey: string | null;
  // Source id -> target id for rows that now exist in the target workspace, per Prisma model. Child rows look their parent up here.
  copied: Map<string, Map<string, string>>;
  // The target id that first claimed each unique value in this run, so a later duplicate can point at it.
  seenUnique: Map<string, string>;
  // Prisma models the migration covers. A parent outside this set is not an error: its reference is cleared.
  scope: Set<string>;
  // Parent lookups already answered for this run: "Model:sourceId" -> target id or null.
  parentCache: Map<string, string | null>;
  // Chart-of-account codes in use by live accounts, and per-code counters for suffixed deleted accounts (D-09).
  liveAccountCodes: Set<string>;
  codeCounters: Map<string, number>;
  warnings: MigrationWarning[];
  // Caches for the run: target columns and enum labels per table or type, and warnings already reported per field.
  columnCache: Map<string, Map<string, TargetColumn>>;
  enumCache: Map<string, Set<string>>;
  reported: Set<string>;
}
