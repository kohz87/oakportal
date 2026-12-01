import { describe, expect, it } from "vitest";
import { dueDateExample } from "./due-date-example";

describe("dueDateExample", () => {
  it("is a day two weeks after today, never today", () => {
    expect(dueDateExample(new Date("2026-12-01T04:00:00Z"))).toBe("e.g. 15 Dec 2026");
  });
});
