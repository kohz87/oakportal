import type { Grant } from "./grant-type";

// Expands grants into unique "resource|action" keys.
export function expandGrants(grants: readonly Grant[]): string[] {
  const keys = new Set<string>();
  for (const [resource, actions] of grants) {
    for (const action of actions) keys.add(`${resource}|${action}`);
  }
  return [...keys].sort();
}
