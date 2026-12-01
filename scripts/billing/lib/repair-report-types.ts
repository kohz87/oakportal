// What the duplicate repair found and did. Ids and reason codes only: no names or amounts.
export type RepairReport = {
  mode: "dry-run" | "apply";
  // "plan" while nothing is committed: a dry run, and a report written inside a transaction that may still roll back. It becomes
  // "committed" only once every workspace of an apply run has been committed, so a rolled-back run is never read as applied.
  state: "plan" | "committed";
  // The workspaces whose change has been committed so far (apply only).
  committedWorkspaceIds: string[];
  groupsFound: number;
  cancelled: number;
  resolved: { workspaceId: string; keepId: string; cancelIds: string[] }[];
  skipped: { workspaceId: string; reason: string; ids: string[] }[];
};

export type RepairOptions = {
  apply: boolean;
  workspaceId?: string;
  // Called with the report so far: inside each workspace's transaction before it commits (apply, state "plan"), after each commit,
  // and once at the end.
  writeReport: (report: RepairReport) => Promise<void>;
};
