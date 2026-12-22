// Why an automation will not start Score work while these tools are on. Said at turn-on and on the run that is refused.
export function clientActToolsText(toolNames: readonly string[]): string {
  return (
    "Score can contact clients directly in this workspace (Setup › MCP and agents › Acts directly: " +
    toolNames.join(", ") +
    "). An automation must not start Score work that could reach a client with nobody watching. Switch those off, or hand records to Score yourself."
  );
}
