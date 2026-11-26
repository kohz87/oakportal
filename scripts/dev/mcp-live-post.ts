export interface RpcBody {
  result?: { tools?: { name: string }[]; serverInfo?: { name: string }; isError?: boolean; content?: { text: string }[] };
  error?: { message?: string };
}

// One JSON-RPC POST to the MCP endpoint in JSON mode. Returns the HTTP status and the parsed body.
export async function mcpLivePost(url: string, token: string, id: number, method: string, params: Record<string, unknown>) {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    authorization: "Bearer " + token,
  };
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id, method, params }) });
  const body = (await res.json().catch(() => ({}))) as RpcBody;
  return { status: res.status, body };
}
