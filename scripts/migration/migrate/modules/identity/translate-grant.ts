import { ACTION_MAP, RESOURCE_MAP } from "./grant-translation";

export interface TargetGrant {
  resource: string;
  action: string;
}

// One Oakcloud grant (resource, action) as the Oakportal grants it becomes, or null when it has no equivalent.
export function translateGrant(resource: string, action: string): TargetGrant[] | null {
  const resources = RESOURCE_MAP[resource];
  const actions = ACTION_MAP[action];
  if (!resources || !actions) return null;
  return resources.flatMap((r) => actions.map((a) => ({ resource: r, action: a })));
}
