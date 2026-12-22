// The matching data for a company name check, ported from Oakcloud's company-name-check (the same words, in the same order).
// Keep the matching conservative: no edit-distance, phonetic or stemming rules. Observed registry results allow one-character
// typos and sound-alike variants that such rules would wrongly flag. Data only: the functions that use it are in their own files.

/** Terms ACRA treats as non-distinctive at the end of a proposed name. Matched longest first and stripped repeatedly. */
export const TERMINAL_IGNORED_EXPRESSIONS = [
  "SOUTH EAST ASIA", "ASIA PACIFIC", "SOUTH ASIA", "AND COMPANY", "INTERNATIONAL", "PARTNERSHIPS", "INCORPORATED", "CORPORATION",
  "ASSOCIATES", "PARTNERSHIP", "WORLDWIDE", "SINGAPORE", "HOLDINGS", "PARTNERS", "COMPANY", "TRADING", "HOLDING", "PARTNER", "GROUP", "ASIA",
] as const;

/** Entity-form expressions ignored for name identity. */
export const ENTITY_SUFFIX_EXPRESSIONS = [
  "PUBLIC ACCOUNTING CORPORATION", "LIMITED LIABILITY PARTNERSHIP", "LIMITED PARTNERSHIP", "PRIVATE LIMITED", "SENDIRIAN BERHAD",
  "BERHAD", "LIMITED", "PRIVATE", "LLP", "PAC", "SDN", "BHD", "PTE", "LTD", "LP",
] as const;

/** Confirmed terminal representations. APAC, HLDGS, ASSOC, SGP and WW are deliberately absent: the registry returned those as available. */
export const TERMINAL_ALIASES: Readonly<Record<string, string>> = { SG: "SINGAPORE", INTL: "INTERNATIONAL", CORP: "CORPORATION", CO: "COMPANY" };

/** Plural forms that map to their singular, for the identical-name key. An explicit list: the registry does not strip a plain "s". */
export const PLURAL_CANONICAL: Readonly<Record<string, string>> = {
  ACCOUNTINGS: "ACCOUNTING", SOLUTIONS: "SOLUTION", CONSULTANTS: "CONSULTANT", CONSULTANCIES: "CONSULTANCY", CONSULTATIONS: "CONSULTATION",
  SERVICES: "SERVICE", TECHNOLOGIES: "TECHNOLOGY", SYSTEMS: "SYSTEM", INDUSTRIES: "INDUSTRY", ENTERPRISES: "ENTERPRISE", VENTURES: "VENTURE",
  INVESTMENTS: "INVESTMENT", INVESTORS: "INVESTOR", DEVELOPMENTS: "DEVELOPMENT", DEVELOPERS: "DEVELOPER", DESIGNS: "DESIGN", DESIGNERS: "DESIGNER",
  LOGISTICS: "LOGISTIC", PRODUCTS: "PRODUCT", RESOURCES: "RESOURCE", HOLDINGS: "HOLDING", PARTNERS: "PARTNER", PARTNERSHIPS: "PARTNERSHIP",
  ASSOCIATES: "ASSOCIATE",
};

/** Families of words that make a name "similar" when exactly one word in the same place is swapped for another in its family. */
export const SIMILARITY_FAMILIES: readonly ReadonlySet<string>[] = [
  new Set(["CONSULTING", "CONSULTANT", "CONSULTANCY", "CONSULTATION"]),
  new Set(["ACCOUNTING", "ACCOUNTANT", "ACCOUNTANCY"]),
  new Set(["ADVISORY", "ADVISER", "ADVISOR"]),
  new Set(["MANAGEMENT", "MANAGER"]),
  new Set(["TECHNOLOGY", "TECHNOLOGICAL"]),
];

/** A name with one of these words needs a manual review, whatever the register holds. */
export const REVIEW_REQUIRED_TOKENS: ReadonlySet<string> = new Set(["INC"]);

/** Register statuses that mean the entity no longer exists. Matched in lower case, anywhere in the status. */
export const DEAD_STATUS_WORDS = ["struck off", "deregistered", "dissolved", "amalgamated"] as const;

/** Entity types that can block a proposed name, in lower case. Other types are never returned or counted. */
export const ALLOWED_ENTITY_TYPES = ["local company", "foreign company"] as const;

/** Most candidate rows read for one name. More than this many registered names matching one name is read as too many to check. */
export const CANDIDATE_ROW_LIMIT = 500;
/** Longest time the register query may run. Set inside its transaction, so the database stops the query. */
export const CANDIDATE_QUERY_TIMEOUT_MS = 3000;
/** Longest time all the name checks of one submit may take together, so a slow database cannot hold a response for long. */
export const RECHECK_TOTAL_TIMEOUT_MS = 5000;

export const TERMINAL_DOMAIN_PATTERN = /\.(?:CO|COM|EDU|GOV|NET|ORG|SG)\s*$/i;
export const APOSTROPHE_PATTERN = /[’']/g;
export const NON_ALPHANUMERIC_PATTERN = /[^A-Z0-9]+/g;
export const SINGAPORE_POSSESSIVE_PATTERN = /\bS\s*[’']\s*PORE\b/g;
