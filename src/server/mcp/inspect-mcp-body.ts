export type McpBodyKind = "batch" | "tool-call" | "other";

// Looks at the JSON-RPC body of a POST without consuming it. The endpoint takes one message per request: an array (a batch)
// is refused, and a tools/call is what counts against the token's allowance. Unreadable bodies are left to the transport.
export async function inspectMcpBody(request: Request): Promise<McpBodyKind> {
  if (request.method !== "POST") return "other";
  let message: unknown;
  try {
    message = JSON.parse(await request.clone().text());
  } catch {
    return "other";
  }
  if (Array.isArray(message)) return "batch";
  const method = message && typeof message === "object" ? (message as { method?: unknown }).method : null;
  return method === "tools/call" ? "tool-call" : "other";
}
