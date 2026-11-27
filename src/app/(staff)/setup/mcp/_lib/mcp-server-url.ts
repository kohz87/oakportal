// The address agents connect to: this portal's address plus /mcp (APP_URL), or the path alone when none is set.
export function mcpServerUrl(): string {
  const base = (process.env.APP_URL ?? "").trim().replace(/\/+$/, "");
  return base + "/mcp";
}
