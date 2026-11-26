import { ValidationError } from "@/lib/errors";
import { findBranchErrors, type BranchCheckStage } from "./validate-branches";

export function assertBranchesValid(stages: BranchCheckStage[]): void {
  const errors = findBranchErrors(stages);
  if (errors.length > 0) throw new ValidationError("The branches in this pipeline are invalid.", { branches: errors });
}
