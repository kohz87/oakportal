// The answer on the public surface: MCP does not exist there, so it looks like any other missing path.
export function plainNotFoundResponse(): Response {
  return new Response("Not found", { status: 404 });
}
