import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { getUpdateChecker } from "@/lib/version/get-update-checker";
import { readUpdateSettings } from "@/lib/version/read-update-settings";
import type { UpdateCheck } from "@/lib/version/update-check-types";

export interface UpdateStatusView {
  /** The last answer, or null when no check has finished yet (this run of the app). */
  check: UpdateCheck | null;
  /** Whether this person may press "Check now" (the permission that guards saving Workspace settings). */
  canCheck: boolean;
  /** The GitHub repository the check looks at, or null when it is off. */
  repo: string | null;
}

// For the About page. Anyone who can open Setup may read it. It never waits for GitHub: it shows the last answer. For people
// who may check (and only them) it also starts a check in the background when one is due.
export async function getUpdateStatus(ctx: Ctx): Promise<UpdateStatusView> {
  const checker = getUpdateChecker();
  const canCheck = await hasPermission(ctx, "workspace", "update");
  if (canCheck) checker.refreshIfStale();
  const settings = readUpdateSettings();
  return { check: checker.peek(), canCheck, repo: settings.on ? settings.repo : null };
}
