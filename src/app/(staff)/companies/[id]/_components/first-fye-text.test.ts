import { describe, expect, it } from "vitest";
import { firstFyeText } from "./first-fye-text";

describe("firstFyeText", () => {
  it("derives the first year end from the incorporation date and the year end", () => {
    expect(firstFyeText("2025-03-04T00:00:00.000Z", 31, 12)).toBe("31 Dec 2025");
    expect(firstFyeText("2025-12-31", 31, 12)).toBe("31 Dec 2025");
    expect(firstFyeText("2025-12-31T00:00:00.000Z", 30, 6)).toBe("30 Jun 2026");
    expect(firstFyeText("2025-01-10", 31, 3)).toBe("31 Mar 2025");
    expect(firstFyeText("2025-01-10", 31, 4)).toBe("30 Apr 2025");
  });

  it("says Not recorded without an incorporation date or a year end", () => {
    expect(firstFyeText(null, null, null)).toBe("Not recorded");
    expect(firstFyeText("2025-03-04", null, 12)).toBe("Not recorded");
  });

  it("uses the end of a stored period that starts on the incorporation date over the derived year end", () => {
    const stored = [{ periodStart: "2025-03-04T00:00:00.000Z", periodEnd: "2026-06-30T00:00:00.000Z" }];
    expect(firstFyeText("2025-03-04", 31, 12, stored)).toBe("30 Jun 2026");
  });

  it("takes the earliest end when several stored periods start on the incorporation date", () => {
    const stored = [
      { periodStart: new Date("2025-03-04T00:00:00.000Z"), periodEnd: new Date("2026-06-30T00:00:00.000Z") },
      { periodStart: new Date("2025-03-04T00:00:00.000Z"), periodEnd: new Date("2025-12-31T00:00:00.000Z") },
    ];
    expect(firstFyeText("2025-03-04", 30, 6, stored)).toBe("31 Dec 2025");
  });

  it("ignores stored periods that start on another date", () => {
    const stored = [{ periodStart: "2025-04-01", periodEnd: "2026-03-31" }];
    expect(firstFyeText("2025-03-04", 31, 12, stored)).toBe("31 Dec 2025");
    expect(firstFyeText(null, null, null, stored)).toBe("Not recorded");
  });
});
