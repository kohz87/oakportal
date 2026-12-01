// What the regeneration found and did. Ids, counts and reason codes only: no names, dates or amounts.
export type ServiceRegenerationEntry = {
  workspaceId: string;
  clientServiceId: string;
  // Why the service would get nothing (or only part), as codes: NO_RULES_ON_VARIANT, ALL_RULES_OFF, RULES_MISSING_INPUT,
  // RULE_NOT_PUBLISHED, NO_YEAR_END, NO_PLANNABLE_RULES, CLOSE_MATCHES_HELD_BACK, NOTHING_TO_ADD.
  reasons: string[];
  // Dry run: what would happen. Apply: what happened.
  rulesAttached: number;
  created: number;
  linked: number;
  // Ids of the open deadlines it would link (apply: linked); a deadline is listed under one service only.
  linkedIds: string[];
  // Deadlines with a close but not equal match, held back instead of made twice; a person decides (ids of the existing rows).
  nearMissIds: string[];
  redated: number;
  // Open deadlines no longer in the plan; the daily job cancels these the same way (closed, filed and waived ones are never touched).
  cancelled: number;
  // Open deadlines no longer planned that staff worked on: they stay open for review.
  kept: number;
};

export type RegenerationReport = {
  mode: "dry-run" | "apply";
  // "plan" until an apply run has finished every workspace; "committed" after. A dry run stays "plan".
  state: "plan" | "committed";
  committedWorkspaceIds: string[];
  servicesChecked: number;
  // Companies with a year end and no active service: no rule can name them, so nothing is generated for them. A decision for the owner.
  companiesWithYearEndAndNoActiveService: { count: number; ids: string[] };
  totals: { rulesAttached: number; created: number; linked: number; redated: number; cancelled: number; kept: number };
  services: ServiceRegenerationEntry[];
  failures: { workspaceId: string; clientServiceId: string; code: string }[];
};

export type RegenerationOptions = {
  apply: boolean;
  workspaceId?: string;
  // Called with the report so far: after each workspace and once at the end.
  writeReport: (report: RegenerationReport) => Promise<void>;
};
