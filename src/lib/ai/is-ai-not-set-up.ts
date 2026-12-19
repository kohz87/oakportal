import { AppError } from "@/lib/errors";

const NOT_SET_UP_CODES = new Set(["AI_NOT_SET_UP", "AI_NEEDS_DEFAULT"]);

// True when the error means no AI connector can be used yet: none is set up, or several are enabled and none is the default.
export function isAiNotSetUp(err: unknown): boolean {
  return err instanceof AppError && NOT_SET_UP_CODES.has(err.code);
}
