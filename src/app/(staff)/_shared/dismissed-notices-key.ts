/** sessionStorage key holding what the person hid of the system notices (mail off, scheduler off, jobs) in this browser session; one per workspace. */
export function dismissedNoticesKey(workspaceId: string): string {
  return "op_dismissed_notices:" + workspaceId;
}

/** Window event sent in this tab when notices are hidden, so every strip updates at once. */
export const DISMISSED_NOTICES_EVENT = "op:notices-dismissed";

/** Separates the stored tokens. */
export const NOTICE_TOKEN_SEPARATOR = "\n";
