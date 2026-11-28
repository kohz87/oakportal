import type { PrismaClient } from "@/generated/prisma/client";
import type { SourceFilesPort, SourcePort } from "../source/source-port";
import type { TargetColumn } from "../engine/target-columns";

export interface MigrationWarning {
  module: string;
  table: string;
  sourceId: string | null;
  message: string;
}

// A parent link written after the row: the parent was not copied yet when the row was (a later row of the same table, or a
// table of a later module). targetId is the Oakportal id of the row; the link is set once the parent is copied.
export interface LateLink {
  model: string;
  targetId: string;
  // The row's id in the Oakcloud backup, for warnings (the target id means nothing to the person reading the report).
  sourceId: string | null;
  field: string;
  parentModel: string;
  sourceParentId: string;
}

export interface TableCounts {
  read: number;
  written: number;
  skipped: number;
  // Skipped rows counted by reason, so the report says why.
  reasons: Record<string, number>;
  // Rows put in the recycle bin because Oakcloud had them soft-deleted (S3): how many, and the original deletion times
  // they had in Oakcloud (earliest and latest, ISO).
  // Rows that were new in Oakportal and rows that already existed and were overwritten with the backup's values (a re-import).
  // Set by a real import only; a preview does not look rows up.
  created?: number;
  updated?: number;
  // Rows that already existed and were left as they were (a person already in Oakportal), not overwritten.
  kept?: number;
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
  source: SourcePort;
  target: PrismaClient;
  workspaceId: string;
  sourceTenantId: string;
  dryRun: boolean;
  // True when the workspace was already in Oakportal before this run (a re-run). Memberships are then never created: people an
  // Admin removed must not come back. Unset counts as false.
  workspaceExisted?: boolean;
  // When this run started. Rows that were soft-deleted in Oakcloud are put in the recycle bin with this time (S3).
  runAt: Date;
  // Stored files of the source (the backup's files, or the fixture's uploads folder). Null: files are not copied.
  files: SourceFilesPort | null;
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
  // Target columns that Oakcloud has no data for ("Table.column"), listed once in the report.
  newColumns: Set<string>;
  // Parent links still to be set (see LateLink); applied when their parent has been copied.
  lateLinks: LateLink[];
  // Caches for the run: target columns and enum labels per table or type, and warnings already reported per field.
  columnCache: Map<string, Map<string, TargetColumn>>;
  enumCache: Map<string, Set<string>>;
  reported: Set<string>;
}
