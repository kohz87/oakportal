import { ConflictError } from "../../../src/lib/errors";
import type { ConvertEntry } from "./convert-report-types";

// Refuses when a template no longer stands where it stood when the decision was made. Called under the locks, right before something changes.
export function requireSameStage(before: ConvertEntry, now: ConvertEntry): void {
  const told = ({ wordTemplateId, madeTemplateId, outcome, codes, notes }: ConvertEntry) => JSON.stringify([wordTemplateId, madeTemplateId, outcome, codes, notes]);
  if (told(before) !== told(now)) throw new ConflictError("This template changed while the run went on. Run the step again.");
}
