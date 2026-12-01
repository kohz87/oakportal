// What the duplicate repair found and did. Ids and reason codes only: no names or amounts.
export type RepairReport = {
  mode: "dry-run" | "apply";
  groupsFound: number;
  cancelled: number;
  resolved: { workspaceId: string; keepId: string; cancelIds: string[] }[];
  skipped: { workspaceId: string; reason: string; ids: string[] }[];
};

export type RepairOptions = {
  apply: boolean;
  workspaceId?: string;
  // Called with the report so far: inside each workspace's transaction before it commits (apply), and once at the end.
  writeReport: (report: RepairReport) => Promise<void>;
};
