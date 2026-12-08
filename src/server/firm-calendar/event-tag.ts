// The tag value of one event: "<workspaceId>:<KIND>:<source id>". The workspace in front keeps two workspaces (or two connectors) that share
// one mailbox calendar from ever treating each other's events as their own.
export function eventTag(workspaceId: string, key: string): string {
  return workspaceId + ":" + key;
}
