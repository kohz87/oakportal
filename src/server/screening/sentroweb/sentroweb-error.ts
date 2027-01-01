import type { SentrowebErrorCode } from "@/lib/screening/sentroweb-error-codes";

export interface SentrowebErrorFacts {
  /** The search was sent, or may have been: a credit may be spent, and nothing may send it again. */
  searchSubmitted?: boolean;
  /** Only when Sentroweb itself said that the search costs nothing (0). Left out, the cost is not known. */
  credits?: number;
}

// A check that has no result, with why. Its message is the code, never words of a page, so it can be logged.
export class SentrowebError extends Error {
  readonly searchSubmitted: boolean;
  readonly credits?: number;

  constructor(readonly code: SentrowebErrorCode, facts: SentrowebErrorFacts = {}) {
    super(code);
    this.name = "SentrowebError";
    this.searchSubmitted = facts.searchSubmitted ?? false;
    this.credits = facts.credits;
  }
}
