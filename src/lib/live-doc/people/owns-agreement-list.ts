import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { isAgreementRepeat } from "@/lib/templates/agreement/is-agreement-repeat";
import { listRepeat } from "./list-repeat";

// Whether a document has its own signers or representatives, in place of its agreement's: somebody moved, added or took out one of them in it (peopleOrder), or did so before it was made (picks, what it was made from).
export function ownsAgreementList(state: LiveState, list: string, picks: Readonly<Record<string, unknown>> | null = null): boolean {
  if (!isAgreementRepeat(listRepeat(list))) return false;
  return Object.hasOwn(state.peopleOrder ?? {}, list) || (picks !== null && Object.hasOwn(picks, list));
}
