import type { SentrowebCategory } from "@/lib/screening/sentroweb-match";

// Every address, selector and text of Sentroweb's pages that the check goes by. When Sentroweb changes its pages, this is the one file to mend: a test keeps these out of every other file.

export const PATHS = {
  signIn: "/SentroWeb/login",
  search: "/SentroWeb/main?tab=search",
  main: "/SentroWeb/main",
} as const;

/** What the page itself calls. The check only listens; it never calls them. */
export const CALLS = {
  authenticate: "/sentroweb-service/auth/private/authenticate",
  checkQuota: "/sentroweb-service/account/private/checkquota",
  initializeApp: "/sentroweb-service/account/private/initializeApp",
  search: "/sentroweb-service/screening/private/search",
} as const;

export const SIGN_IN = {
  accountId: 'input[name="accountId"]',
  username: 'input[name="username"]',
  password: 'input[name="password"]',
  submit: "button",
} as const;

export const MENU = { toggle: ".bars.icon", item: ".menu .item, .ui.menu a, .ui.dropdown .item, .item", signOutText: "Logout" } as const;

export const FORM = {
  name: 'form input[placeholder="Search name"]',
  country: "form .searchCountry",
  /** The text of the closed list; it has the class below while nothing is chosen. */
  countryShown: "form .searchCountry > .text",
  countryNoneClass: "default",
  countryItem: "form .searchCountry .menu .item",
  countryItemText: ".text",
  dateOfBirth: 'form input[name="birthDate"]',
  /** The inputs inside never change: a ticked box has the class below on the element around it. */
  box: "form .checkbox",
  boxLabel: "label",
  boxTickedClass: "checked",
  submit: "form button.search-button",
  /** SEARCH stays off until there is a name and a type. */
  submitOn: "form button.search-button:not(.disabled):not([disabled])",
  button: "form button",
  exportText: "EXPORT",
} as const;

export const BOXES = { individual: "Individual", entity: "Entity", fuzzy: "Fuzzy Search", male: "Male", female: "Female" } as const;

export const DIALOG = {
  root: ".ui.modal.visible.active, .ui.modal.visible, .modal.visible",
  header: ".header",
  content: ".modal-content",
  costHeader: "Credit Deduction",
  cancel: ".actions button.negative",
  confirm: ".actions button.positive",
  reportText: "Report Generation Success",
  reportLink: ".modal a",
} as const;

export const RESULT_TITLE = ".accordion .search-result-div .title.search-title-div";

export const PATTERNS = {
  balance: /Balance:\s*([\d,]+)/,
  cost: /^\s*(\d+)\s+credit\(s\)\s+will be deducted for this search\.?\s*$/i,
  title: /^(.*?)\s*\[(\d+)\s+matches?\]\s*$/,
  /** A step at sign-in that only a person can do. "2FA" is not in it: the ordinary page advertises that. */
  extraStep: /verification code|one[- ]time|\botp\b|captcha|authenticator|not a robot/i,
} as const;

/** The headings of a result. */
export const TITLES: Readonly<Record<string, SentrowebCategory>> = {
  "FATF Country/ Region": "FATF",
  "Politically Exposed Persons (PEP)/ Relative or Close Associate of PEP/SIP": "PEP",
  "Special Interest Persons": "SIP",
  "Special Interest Entities": "SIE",
};

/** The lists in the answer. */
export const LISTS: Readonly<Record<string, SentrowebCategory>> = { fatfCountries: "FATF", pepPersons: "PEP", sipPersons: "SIP", sieEntities: "SIE" };

/** The headings each kind of search shows. The one for FATF is there only when a country was searched. */
export const EXPECTED: Readonly<Record<"ENTITY" | "INDIVIDUAL", readonly SentrowebCategory[]>> = { ENTITY: ["SIE"], INDIVIDUAL: ["FATF", "PEP", "SIP"] };
