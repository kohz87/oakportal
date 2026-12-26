import type { SectionUsers } from "@/server/templates/library/list-section-users";
import { sectionUsersText } from "../../_lib/section-users-text";

// Which templates and services a change to a section reaches, in one sentence. Services are named only as far as the person may see them (listSectionUsers).
export function sectionReachText(users: SectionUsers): string {
  const used = sectionUsersText(users);
  return used === "" ? "No template or service uses it yet." : "Used by " + used + (users.services.length > 0 ? " (" + users.services.join(", ") + ")" : "") + ".";
}
