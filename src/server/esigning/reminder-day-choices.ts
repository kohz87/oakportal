// The day choices for "Remind every" and "Remind before expiry". Shared by the wizard, the envelope page and the server; no imports, so the browser can use it too.
export const REMIND_EVERY_DAYS = [2, 3, 5, 7, 14] as const;
export const REMIND_BEFORE_DAYS = [1, 2, 3, 5, 7] as const;
