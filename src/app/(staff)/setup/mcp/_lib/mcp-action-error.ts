import { AppError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import type { McpActionState } from "./mcp-action-state";

// Maps a thrown error to the state a form shows. Typed errors show their message; anything else is logged and
// shown as a plain sentence.
export function mcpActionError(err: unknown): McpActionState {
  if (err instanceof ValidationError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
  if (err instanceof AppError) return { ok: false, error: err.message };
  logger.error("MCP action failed", { reason: err instanceof Error ? err.message : "unknown" });
  return { ok: false, error: "Something went wrong. Try again." };
}
