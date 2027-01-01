import type { Browser, Page } from "puppeteer-core";
import type { SentrowebSettings, SentrowebTimeouts } from "./types";

/** What the page itself asked Sentroweb and was told, as watchTraffic writes it down. */
export interface Traffic {
  signInStatus: number | null;
  /** The page's first call was answered: only then are its balance and its boxes real. */
  isReady: boolean;
  /** The page asked what the search costs, so the press on SEARCH reached it. */
  askedCost: boolean;
  cost: { status: number; deducts: boolean | null; newNames: number | null } | null;
  /** The page sent the search. Noted at the request itself, so it holds whatever comes after. */
  sentSearch: boolean;
  answer: { status: number; body: string | null } | null;
  /** The last calls as "POST search 200", for the log. */
  recentCalls: string[];
}

/** One signed-in browser window, which every step works on. */
export interface SentrowebTab {
  settings: SentrowebSettings;
  timeouts: SentrowebTimeouts;
  browser: Browser;
  page: Page;
  traffic: Traffic;
  downloadDir: string;
  signedInAgain: boolean;
  closed: boolean;
}

/** After SEARCH: the box that asks to confirm this many credits, or a search that costs nothing and has started already. */
export type CostGate = { kind: "box"; credits: number } | { kind: "free" };
