import type { IntegerOperand } from "./date-expression-schema";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import { ValidationError } from "@/lib/errors";
import type { EngineContext } from "./types";

const OFFSET_LIMIT = 3660;

// A literal integer, or an INTEGER parameter supplied by the caller.
export function resolveIntegerOperand(operand: IntegerOperand, ctx: EngineContext): number {
  if (typeof operand === "number") return operand;
  const value = ctx.parameters[operand.key];
  if (value === undefined || value === null) throw new MissingDeadlineInputError("Parameter " + operand.key + " is required");
  if (typeof value !== "number" || !Number.isSafeInteger(value) || Math.abs(value) > OFFSET_LIMIT) {
    throw new ValidationError("Parameter " + operand.key + " must be an integer between -3660 and 3660");
  }
  return value;
}
