import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { partyRule } from "./party-rule";
import type { PartyRule } from "./party-types";

// Whom a list of one document takes. As partyRule, and for the signers and authorised representatives of an agreement, whom one document may choose for itself: anybody, and nobody by default, because the agreement says
// who they are until then.
export function documentListRule(tag: string): PartyRule | null {
  const repeat = listRepeat(tag);
  if (!isAgreementRepeat(repeat)) return partyRule(tag);
  return { namespace: repeat === "signers" ? "signer" : "authorisedRepresentative", sources: ["officers", "shareholders", "contacts"], single: false, officerRoles: [], defaultAll: false };
}
