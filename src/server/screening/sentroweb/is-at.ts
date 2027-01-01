import type { SentrowebTab } from "./session-types";

// Whether the browser stands on a page whose address begins with this path.
export function isAt({ page }: Pick<SentrowebTab, "page">, path: string): boolean {
  const url = URL.parse(page.url());
  return url !== null && url.pathname.toLowerCase().startsWith(path.toLowerCase());
}
