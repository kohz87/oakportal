import type { HTTPResponse } from "puppeteer-core";
import { callLabel } from "./call-label";
import { isRecord } from "./is-record";
import type { Traffic } from "./session-types";

const KEPT_CALLS = 8;

// Writes down what Sentroweb answered to a call of its own page. An answer that can't be read counts as none.
export async function noteResponse(traffic: Traffic, response: HTTPResponse): Promise<void> {
  const request = response.request();
  const status = response.status();
  const label = callLabel(new URL(response.url()).pathname);
  if (["xhr", "fetch"].includes(request.resourceType())) traffic.recentCalls = [...traffic.recentCalls, request.method() + " " + label + " " + status].slice(-KEPT_CALLS);
  if (request.method() !== "POST") return;
  if (label === "authenticate") traffic.signInStatus = status;
  if (label === "initializeApp" && status === 200) traffic.isReady = true;
  if (label === "search") traffic.answer = { status, body: await response.text().catch(() => null) };
  if (label === "checkQuota") {
    const said: unknown = await response.json().catch(() => null);
    const cost = isRecord(said) ? said : {};
    traffic.cost = { status, deducts: typeof cost.deductCredit === "boolean" ? cost.deductCredit : null, newNames: Array.isArray(cost.uniqueNames) ? cost.uniqueNames.length : null };
  }
}
