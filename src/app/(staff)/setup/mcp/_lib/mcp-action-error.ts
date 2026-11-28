import { errorToForm } from "@/lib/error-to-form";
import type { McpActionState } from "./mcp-action-state";

// Maps a thrown error to the state a form shows. Typed errors show their message; anything else is logged and
// shown as a plain sentence.
export function mcpActionError(err: unknown): McpActionState {
  const mapped = errorToForm(err, "MCP action failed");
  if (mapped.isValidation) return { ok: false, error: mapped.error, fieldErrors: mapped.fieldErrors };
  return { ok: false, error: mapped.error };
}
