import { officerRolesForTag } from "@/lib/templates/oak-doc/officer-roles-for-tag";
import type { PartyRule } from "./party-types";

// The directors' posts, as the OfficerRole enum stores them.
const DIRECTOR_ROLES = ["DIRECTOR", "MANAGING_DIRECTOR", "ALTERNATE_DIRECTOR", "NOMINEE_DIRECTOR"];

// How a template tag picks its people. Officers lists take the roles their tag names; "repeat.contacts" takes any contact; directors and
// shareholders are listed by default (the template says "everyone"). selected* tags pick one person. Null for any other tag (the
// signers and authorised representatives are the agreement's choice, not a pick).
export function partyRule(tag: string): PartyRule | null {
  if (tag === "repeat.contacts" || tag.startsWith("repeat.contacts.")) {
    return { namespace: "contact", sources: ["officers", "shareholders", "contacts"], single: false, officerRoles: [], defaultAll: false };
  }
  if (tag === "repeat.officers" || tag.startsWith("repeat.officers.")) {
    return { namespace: "officer", sources: ["officers"], single: false, officerRoles: officerRolesForTag(tag) ?? [], defaultAll: false };
  }
  if (tag === "repeat.directors") {
    return { namespace: "director", sources: ["officers"], single: false, officerRoles: DIRECTOR_ROLES, defaultAll: true };
  }
  if (tag === "repeat.shareholders") {
    return { namespace: "shareholder", sources: ["shareholders"], single: false, officerRoles: [], defaultAll: true };
  }
  if (tag === "selectedContact") {
    return { namespace: "selectedContact", sources: ["officers", "shareholders", "contacts"], single: true, officerRoles: [], defaultAll: false };
  }
  if (tag === "selectedDirector") {
    return { namespace: "selectedDirector", sources: ["officers"], single: true, officerRoles: DIRECTOR_ROLES, defaultAll: false };
  }
  if (tag === "selectedShareholder") {
    return { namespace: "selectedShareholder", sources: ["shareholders"], single: true, officerRoles: [], defaultAll: false };
  }
  return null;
}
