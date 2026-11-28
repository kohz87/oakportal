import type { CyclePeriod } from "./build-cycle-periods";

// A period handed to the plan builder: a cadence period, or an obligation period with its year of assessment.
export type PlanPeriod = CyclePeriod & { obligation?: boolean; yearOfAssessment?: number | null; needsReview?: boolean };
