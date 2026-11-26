import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

// A failed tool result: the agent sees the message, and the call is marked as an error.
export function toolErrorResult(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}
