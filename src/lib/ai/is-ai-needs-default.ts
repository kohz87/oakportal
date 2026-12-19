import { AppError } from "@/lib/errors";

// True when the error means several AI connectors are switched on and none is the default.
export function isAiNeedsDefault(err: unknown): boolean {
  return err instanceof AppError && err.code === "AI_NEEDS_DEFAULT";
}
