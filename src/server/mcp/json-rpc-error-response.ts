// A JSON-RPC style error for refusals before the MCP server runs. A 401 carries the Bearer challenge.
export function jsonRpcErrorResponse(status: number, message: string): Response {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (status === 401) headers["WWW-Authenticate"] = 'Bearer realm="oakportal-mcp"';
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }), { status, headers });
}
