import { describe, expect, it } from "vitest";
import { summarizeRequestItems } from "./summarize-request-items";

describe("summarizeRequestItems", () => {
  it("counts received items and rounds the percentage", () => {
    expect(summarizeRequestItems(["RECEIVED", "WAITING", "WAITING"])).toEqual({ received: 1, total: 3, percent: 33 });
  });

  it("reports zero for an empty checklist", () => {
    expect(summarizeRequestItems([])).toEqual({ received: 0, total: 0, percent: 0 });
  });
});
