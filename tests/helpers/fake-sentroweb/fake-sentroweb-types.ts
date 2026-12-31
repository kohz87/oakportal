export type FixtureCase = "entity-clear" | "entity-match" | "individual-clear" | "individual-match";

export interface FakeOptions {
  balance: number;
  /** Credits the box asks to confirm. */
  modalCost: number;
  /** The sign-in is accepted, but the page asks for a one-time code. */
  requireOtp: boolean;
  /** The page after sign-in has no search form. */
  unexpectedLanding: boolean;
  /** The page says "Balance: 0" until its first call is answered: how long that takes, and with which status. */
  initDelayMs: number;
  initStatus: number;
  /** Like the real site: a name that was searched before costs nothing, and the page searches at once, without a box. */
  freeRepeats: boolean;
  /** With freeRepeats: names in the cost answer of a repeat, the search of a repeat that fails, and how long its cost answer takes. */
  repeatQuotaUniqueNames: string[];
  failRepeatSearches: boolean;
  repeatQuotaDelayMs: number;
  /** The search costs credits, but no box comes. */
  suppressModal: boolean;
  /** The page also calls this path on SEARCH, to test what the log says of it. */
  diagnosticFetchPath: string | null;
  searchDelayMs: number;
  searchStatus: number;
  pdfDelayMs: number;
  pdfStatus: number;
  /** The result has no headings. */
  omitResultTitles: boolean;
  /** This request for the main page, counted from 1, gets the sign-in page instead. */
  expireSessionOnMainRequest: number | null;
  resolveCase: (name: string, searchType: "INDIVIDUAL" | "ENTITY") => FixtureCase;
  countrySelection: "works" | "ignored" | "wrong-option";
  /** The list does nothing on Enter, so Enter only does what a browser does in a form. */
  dropdownEnterHandler: boolean;
  /** The page starts the search by itself when a country is chosen. */
  submitsWhenCountryChosen: boolean;
  rewriteDateOfBirth: boolean;
  /** What Individual does not bring. */
  omitIndividualFields: "none" | "date" | "gender";
  /** Male is there and ticked for every type; "stuck" can't be cleared. */
  staleGender: "none" | "ticked" | "stuck";
  /** SEARCH comes on this much later, and right before that the page changes a filter by itself. */
  enableDelayMs: number;
  lateFilterChange: "none" | "gender" | "country";
  /** What the answer says was searched, instead of what was sent (null: nothing). */
  echoCountry: string | null | undefined;
  echoDateOfBirth: string | null | undefined;
  echoFuzzy: boolean | undefined;
}

export interface FakeEvent {
  type: "authenticate" | "checkquota" | "search" | "download" | "logout" | "cancel-clicked" | "forbidden-click" | "main-page";
  detail?: string;
}

export interface FakeSearch {
  name: string;
  searchEntity: boolean;
  searchIndividual: boolean;
  fuzzy: boolean;
  country: string;
  dateOfBirth: string;
  gender: unknown;
}

export interface FakeSentroweb {
  baseUrl: string;
  /** Can be changed while it runs. */
  options: FakeOptions;
  events: FakeEvent[];
  searches: FakeSearch[];
  count(type: FakeEvent["type"]): number;
  close(): Promise<void>;
}
