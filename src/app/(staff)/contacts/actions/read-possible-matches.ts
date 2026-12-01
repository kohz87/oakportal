import type { ActionState } from "../../_shared/action-result";
import type { PossibleMatch, WarnedContact } from "./possible-match-failure";

// The contacts an Add contact result says may be duplicates, and what the warning was about; empty for any other result.
export function readPossibleMatches(state: ActionState): { matches: PossibleMatch[]; warned: WarnedContact | null } {
  if (!state || state.ok || !("possibleMatches" in state) || !Array.isArray(state.possibleMatches)) return { matches: [], warned: null };
  const warned = "warned" in state ? (state.warned as WarnedContact) : null;
  return { matches: state.possibleMatches as PossibleMatch[], warned };
}
