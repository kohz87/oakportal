import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { currentSurface } from "@/lib/surface/current-surface";
import { authenticateAgent } from "./auth/authenticate-agent";
import { consumeTokenRate } from "./auth/consume-token-rate";
import { isSocketAllowed } from "./auth/is-socket-allowed";
import { effectiveScopes } from "./auth/effective-scopes";
import { trustedSocketIp } from "./auth/trusted-socket-ip";
import { buildMcpServer } from "./build-mcp-server";
import { enabledToolNames } from "./enabled-tool-names";
import { inspectMcpBody } from "./inspect-mcp-body";
import { jsonRpcErrorResponse } from "./json-rpc-error-response";
import { plainNotFoundResponse } from "./plain-not-found-response";
import { runMcpTool } from "./run-mcp-tool";
import { MCP_TOOL_HANDLERS } from "./tools/registry";

// The MCP endpoint, stateless: each request gets its own server and transport. Gates, in order: the staff surface,
// the socket (loopback unless MCP_ALLOW_LAN=true; never behind TRUST_PROXY=true without it), the bearer token and its creator,
// then one message per request (a JSON-RPC batch is refused) and the per-token rate limit, counted for each tools/call.
// Only the tools that are switched on and in the token's effective scopes are listed or callable.
export async function handleMcpRequest(request: Request): Promise<Response> {
  if (currentSurface() === "public") return plainNotFoundResponse();
  // server.mjs sets the socket address with a signature; without a valid one the socket counts as not this machine.
  const socketIp = trustedSocketIp(request.headers, process.env.SESSION_SECRET);
  if (!isSocketAllowed(socketIp, process.env.MCP_ALLOW_LAN === "true", process.env.TRUST_PROXY === "true")) {
    return jsonRpcErrorResponse(403, "MCP answers only from this machine.");
  }
  const auth = await authenticateAgent(request.headers.get("authorization"), socketIp);
  if (!auth.ok) return jsonRpcErrorResponse(auth.status, auth.message);
  const bodyKind = await inspectMcpBody(request);
  if (bodyKind === "batch") return jsonRpcErrorResponse(400, "Send one JSON-RPC message per request. Batches are not accepted.");
  if (bodyKind === "tool-call" && !(await consumeTokenRate(auth.tokenId))) {
    return jsonRpcErrorResponse(429, "Too many calls for this token. Wait a minute and try again.");
  }
  const { ctx } = auth;
  const enabled = await enabledToolNames(ctx);
  // The Score connection's token follows the switches; other tokens keep their own scopes.
  const scopes = await effectiveScopes(ctx, auth.tokenId, auth.scopes, enabled);
  const tools = MCP_TOOL_HANDLERS.filter((tool) => scopes.includes(tool.name) && enabled.includes(tool.name));
  const server = buildMcpServer(tools, (tool, args) => runMcpTool({ ctx, tool, args, scopes, tokenId: auth.tokenId }));
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request);
}
