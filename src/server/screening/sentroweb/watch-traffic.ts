import type { Page } from "puppeteer-core";
import { callLabel } from "./call-label";
import { noteResponse } from "./note-response";
import type { Traffic } from "./session-types";

// Writes down from now on what the page asks Sentroweb and is told.
export function watchTraffic(page: Page): Traffic {
  const traffic: Traffic = { signInStatus: null, isReady: false, askedCost: false, cost: null, sentSearch: false, answer: null, recentCalls: [] };
  page.on("request", (request) => {
    if (request.method() !== "POST") return;
    const label = callLabel(URL.parse(request.url())?.pathname ?? "");
    if (label === "search") traffic.sentSearch = true;
    if (label === "checkQuota") traffic.askedCost = true;
  });
  page.on("response", (response) => void noteResponse(traffic, response).catch(() => undefined));
  return traffic;
}
