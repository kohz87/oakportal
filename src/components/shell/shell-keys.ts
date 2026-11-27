/** localStorage key for the theme choice. Absent means follow the system. */
export const THEME_STORAGE_KEY = "op_theme";

/** Window event sent when the theme changes, so every toggle follows (ThemeToggle, the profile menu). */
export const THEME_EVENT = "op:theme";

/** Cookie holding the selected company id, read by server components. */
export const COMPANY_COOKIE = "op_company";

export const ALL_COMPANIES = "all";

/** The company picker's "search all companies" choice. It opens the Companies list instead of picking a company. */
export const SEARCH_COMPANIES = "__search";

/** Window event that opens the Ask Score window (sent by openAskScore). */
export const OPEN_SCORE_EVENT = "op:open-score";

/** Window event that opens the search palette (dispatched by SearchTrigger). */
export const OPEN_SEARCH_EVENT = "op:open-search";
