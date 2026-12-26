import { countNoun } from "@/lib/labels/count-noun";
import type { SectionUsers } from "@/server/templates/library/list-section-users";

// "4 templates", "1 service" or "2 templates and 1 service".
export function sectionUsersText({ count, services }: Pick<SectionUsers, "count" | "services">): string {
  return [...(count > 0 ? [countNoun(count, "template")] : []), ...(services.length > 0 ? [countNoun(services.length, "service")] : [])].join(" and ");
}
