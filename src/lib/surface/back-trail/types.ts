/** One address the person has been on: the path, its query text (no "?"), and how far down the page they had scrolled. */
export type TrailEntry = { path: string; query: string; scroll: number };

/** Left by a click on Back: the page it was clicked on, the address it leads to, and whether a key press made the click. */
export type BackMarker = { from: string; href: string; keyboard?: boolean };

/** The most addresses one trail keeps. */
export const TRAIL_LIMIT = 20;
