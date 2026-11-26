// Services the mockup shows per company (matched by UEN). Starts are made-up; none is earlier than January 2025, so each
// company has a short, believable history of deadlines.
export type AssignmentSeed = {
  uen: string;
  variant: string;
  start: string;
  generate: boolean;
  status?: "PAUSED" | "ENDED";
  endDate?: string;
};

export const ASSIGNMENT_SEEDS: AssignmentSeed[] = [
  { uen: "201604421M", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2026-07-01", generate: true },
  { uen: "201604421M", variant: "CORPORATE_TAX", start: "2026-07-01", generate: true },
  { uen: "201812345K", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2025-04-01", generate: true },
  // The mockup shows "No schedule" for this one, so its cycles are not generated.
  { uen: "201812345K", variant: "CORPORATE_TAX", start: "2025-04-01", generate: false },
  { uen: "201733306W", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2025-01-01", generate: true },
  { uen: "201733306W", variant: "PAYROLL_MONTHLY", start: "2026-01-01", generate: true },
  { uen: "201921118E", variant: "CORPORATE_TAX", start: "2025-01-01", generate: true },
  { uen: "201409876H", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2025-01-01", generate: true },
  { uen: "201955512R", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2026-07-01", generate: true },
  // Paused: the mockup says "Waiting for contract" and "No schedule".
  { uen: "202011987D", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2027-01-01", generate: false, status: "PAUSED" },
  { uen: "201511132Z", variant: "CORPORATE_SECRETARIAL_SERVICES", start: "2025-01-01", generate: true },
  // Ended on the end date shown; no schedule after it.
  { uen: "201622240B", variant: "CORPORATE_TAX", start: "2025-01-01", generate: false, status: "ENDED", endDate: "2026-10-31" },
];

export type DeadlineCloseSeed = { uen: string; milestoneKey: string; dueDate: string; proofNote: string };
export type DeadlineWaiveSeed = { uen: string; milestoneKey: string; dueDate: string; reason: string };

// Filed deadlines from the mockup, closed with proof. Each is found by UEN, milestone and due date.
// Northbridge's Corporate Tax service carries the ECI and Form C deadlines. The mockup's AGM and annual-return
// "Filed" rows for Northbridge have no service in the mockup's roster, so they are not seeded.
export const CLOSE_SEEDS: DeadlineCloseSeed[] = [
  { uen: "201921118E", milestoneKey: "form-c-due", dueDate: "2026-11-30", proofNote: "Filed. IRAS acknowledgement attached." },
  { uen: "201921118E", milestoneKey: "eci-due", dueDate: "2026-03-31", proofNote: "ECI filed with IRAS. Acknowledgement on file." },
];

// One deadline waived with a reason (dormant company, client confirmed).
export const WAIVE_SEEDS: DeadlineWaiveSeed[] = [
  { uen: "201511132Z", milestoneKey: "agm-due", dueDate: "2026-06-30", reason: "Dormant company: client confirmed no AGM this year." },
];

// Historical sample deadlines (due before this day) are closed as filed. The few below stay open, so the Deadlines page shows
// the mockup's overdue annual return for Kopi Lane Holdings.
export const HISTORICAL_CUTOFF = "2026-11-01";
export const KEEP_OPEN_SEEDS: { uen: string; milestoneKey: string }[] = [{ uen: "201812345K", milestoneKey: "annual-return-due" }];
