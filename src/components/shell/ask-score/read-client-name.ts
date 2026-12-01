// The client name a page marks for Ask Score: the element with data-client-name (a company page's heading, or the heading of one of
// its edit and audit pages). Empty when the page marks none (a list, a not-found page).
export function readClientName(root: { querySelector(selector: string): { getAttribute(name: string): string | null } | null }): string {
  return root.querySelector("[data-client-name]")?.getAttribute("data-client-name")?.trim() ?? "";
}
