import type { ActionFailure } from "../../_shared/action-result";

export interface PossibleMatch {
  contactId: string;
  fullName: string;
  contactType: string;
  why: string;
}

// A failed Add contact that carries the contacts it may duplicate. The form shows them with a Create anyway button.
export type PossibleMatchFailure = ActionFailure & { possibleMatches: PossibleMatch[]; warned: WarnedContact };

// The name, email and phone the warning was about. The form sends them back with Create anyway, and the server honours it
// only while they still match what is typed.
export interface WarnedContact {
  fullName: string;
  email: string;
  phone: string;
}

// Builds the failure for a list of matches.
export function possibleMatchFailure(matches: PossibleMatch[], warned: WarnedContact): PossibleMatchFailure {
  return {
    ok: false,
    error: "This contact may already exist. Open the match to check, or create it anyway.",
    fieldErrors: {},
    possibleMatches: matches,
    warned,
  };
}
