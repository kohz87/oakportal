import type { NotificationItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { compareVersions } from "@/lib/version/compare-versions";
import { getUpdateChecker } from "@/lib/version/get-update-checker";
import { parseReleaseTag } from "@/lib/version/parse-release-tag";

// One line ("Oakportal 0.3.0 is available") for people who may use the About page's Check now (the Workspace settings
// permission) while the newest release GitHub told us about is newer than this build, even if the latest attempt failed.
// It reads only the saved answer and, for these people, starts a background check when one is due: the bell never waits for GitHub.
export async function updateNotices(ctx: Ctx): Promise<NotificationItem[]> {
  if (!(await hasPermission(ctx, "workspace", "update"))) return [];
  const checker = getUpdateChecker();
  checker.refreshIfStale();
  const check = checker.peek();
  const latest = check?.latest;
  const running = check ? parseReleaseTag("v" + check.current.version) : null;
  const newest = latest ? parseReleaseTag(latest.tag) : null;
  if (!latest || !running || !newest || compareVersions(newest, running) <= 0) return [];
  return [
    {
      id: "update-" + latest.version,
      title: "Oakportal " + latest.version + " is available",
      detail: "See what's new and how to update",
      href: "/setup/about",
    },
  ];
}
