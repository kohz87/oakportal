import type { HomeSource } from "./home-item";

// Start here kinds that Need a fix also covers: that one item is shown at the top, so it is left out of the list there.
// Duplicated billing charges ("duplicate-charge") are a Need a fix source only; Start here never picks them, so they are not listed here.
export const SHARED_SOURCES: readonly HomeSource[] = ["overdue-deadline", "overdue-task", "coverage-error"];
