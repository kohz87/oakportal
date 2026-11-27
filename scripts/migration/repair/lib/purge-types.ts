export interface PurgeFkColumn {
  name: string;
  notNull: boolean;
}

// One foreign key of the migrated schema, as the database holds it.
export interface PurgeFk {
  table: string;
  refTable: string;
  // "a" no action, "r" restrict, "c" cascade, "n" set null, "d" set default.
  onDelete: string;
  columns: PurgeFkColumn[];
  refColumns: string[];
}

// One SQL step. "workspace" steps use $1 = the workspace id; "users" steps use $1 = the list of user ids.
export interface PurgeStep {
  kind: "clear" | "delete";
  table: string;
  column?: string;
  where: string;
  param: "workspace" | "users";
}

export interface PurgeTableCount {
  table: string;
  count: number;
}

export interface PurgeCounts {
  deleted: PurgeTableCount[];
  cleared: number;
}

export interface PurgeUsers {
  deleteIds: string[];
  keptWithOtherMembership: number;
  keptStillReferenced: number;
}

export interface PurgeReport {
  workspaceSlug: string;
  workspaceId: string;
  dryRun: boolean;
  counts: PurgeCounts;
  users: { deleted: number; keptWithOtherMembership: number; keptStillReferenced: number };
  files: { removed: number };
  audit: "written" | "none-no-other-workspace" | "dry-run";
}
