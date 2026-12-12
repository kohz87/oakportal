import { ValidationError } from "@/lib/errors";
import type { FieldProblem } from "./plan-field-values";

// Refused submit: nothing is recorded. The problems say which field is wrong and why, in the order the signer reads them.
export class FieldProblemsError extends ValidationError {
  readonly problems: FieldProblem[];

  constructor(problems: FieldProblem[], fieldErrors: Record<string, string[]>) {
    super("Some fields need attention.", fieldErrors);
    this.problems = problems;
  }
}
