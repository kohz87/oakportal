import { handleMcpRequest } from "@/server/mcp/handle-mcp-request";

// The Oakportal MCP endpoint (Streamable HTTP). It authenticates with its own agent token, so the staff session is not used.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request): Promise<Response> {
  return handleMcpRequest(request);
}

export function GET(request: Request): Promise<Response> {
  return handleMcpRequest(request);
}

export function DELETE(request: Request): Promise<Response> {
  return handleMcpRequest(request);
}
