import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { forgetUntouchedPeople } from "@/lib/live-doc/people/forget-untouched-people";
import { listRepeat } from "@/lib/live-doc/people/list-repeat";
import { setListedPeople } from "@/lib/live-doc/people/set-listed-people";
import { toLivePerson } from "@/lib/live-doc/people/to-live-person";
import { printsServices } from "@/lib/templates/agreement/prints-services";
import { loadAgreementPeople } from "../agreement/load-agreement-people";
import { loadOakDocAgreement } from "../agreement/load-oak-doc-agreement";

// The letter with what its agreement says now: the services, fees and companies, and the signers and authorised representatives in the order
// chosen there; whoever it does not name any more is gone from the letter too, unless something was written about them there. Nobody is asked about these people: the agreement decides who they are, but for the lists the letter has of its own (own), which refresh-live-people.ts brings up to date. A document that prints none of this is left as it is.
export async function refreshLiveAgreement(ctx: Ctx, input: { live: LiveDocument; documentId: string; companyId: string; own: ReadonlySet<string>; at: string; byId: string | null }): Promise<LiveDocument> {
  let { live } = input;
  const { documentId, companyId, own, at, byId } = input;
  if (live.state.agreement) {
    const agreement = await loadOakDocAgreement(ctx, { documentId }, printsServices(live.doc));
    if (!agreement) throw new ConflictError("The agreement of this letter can't be found, so its values can't be read again.");
    live = { ...live, state: { ...live.state, agreement } };
  }
  const people = await loadAgreementPeople(ctx, { companyId, documentId, repeats: Object.keys(live.state.people).map(listRepeat) });
  for (const [list, now] of Object.entries(people)) if (!own.has(list)) live = forgetUntouchedPeople(setListedPeople(live, list, now.map((person) => toLivePerson(person)), { at, byId }), list);
  return live;
}
