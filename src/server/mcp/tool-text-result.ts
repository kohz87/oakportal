import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { sanitizeOutput } from "./output/sanitize-output";

// A successful tool result: the value as compact JSON text, sanitised first.
export function toolTextResult(value: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(sanitizeOutput(value)) }] };
}
