import type { ScreeningTarget } from "./screening-run-schemas";

/** Somebody or something a check can search, with exactly what would be searched. For the server only: it holds the date of birth. */
export interface ScreeningSubject {
  /** "company", or the id of the contact. */
  key: string;
  companyId: string | null;
  contactId: string | null;
  name: string;
  isEntity: boolean;
  country: string | null;
  dateOfBirth: string | null;
  gender: "MALE" | "FEMALE" | null;
  /** What they are to the company, such as "Director, Shareholder". */
  posts: string;
  /** Why they can't be checked now. */
  blocked: string | null;
  /** Searched in the last few minutes. */
  isRecent: boolean;
}

/** What the page is told of a subject. */
export interface ScreeningCandidate {
  key: string;
  name: string;
  about: string;
  blocked: string | null;
  isChosen: boolean;
}

export type { ScreeningTarget };
