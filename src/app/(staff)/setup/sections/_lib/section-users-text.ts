import { countNoun } from "@/lib/labels/count-noun";
import type { SectionUsers } from "@/server/templates/library/list-section-users";

// "4 templates", "1 service" or "2 templates and 1 service".
export function sectionUsersText({ count, serviceCount }: Pick<SectionUsers, "count" | "serviceCount">): string {
  return [...(count > 0 ? [countNoun(count, "template")] : []), ...(serviceCount > 0 ? [countNoun(serviceCount, "service")] : [])].join(" and ");
}
