import { mcpServerUrl } from "../_lib/mcp-server-url";

// The "MCP server online" tile: the address agents connect to, and how they sign in.
export function McpServerHero() {
  return (
    <section className="stat hero mcp-hero">
      <span className="l">
        <span className="dot" />
        MCP server online
      </span>
      <span className="mcp-url">{mcpServerUrl()}</span>
      <span className="s">Streamable HTTP · sign-in per person · permissions of the person who connects</span>
    </section>
  );
}
