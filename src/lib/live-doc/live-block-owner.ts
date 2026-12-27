import type { SignatureAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { LiveState } from "./live-state-schema";
import { personSignKey } from "./people/person-sign-key";

// Who stands in the key of a signature block an {{#each}} wrote out, when the listed person was replaced; null otherwise.
export function liveBlockOwner(state: LiveState, person: SignatureAttrs["person"]): string | null {
  const found = person && state.people[person.list]?.find((one) => one.key === person.key);
  return found?.other ? personSignKey(found) : null;
}
