import { describe, expect, it } from "vitest";
import { sentAtSchema } from "./sent-at-schema";

describe("sentAtSchema", () => {
  it("reads a local moment as Singapore time", () => {
    expect(sentAtSchema.parse("2026-12-01T00:00").toISOString()).toBe("2026-11-30T16:00:00.000Z");
    expect(sentAtSchema.parse("2026-12-01T14:05").toISOString()).toBe("2026-12-01T06:05:00.000Z");
  });
  it("keeps a moment that carries its own offset, and a Date", () => {
    expect(sentAtSchema.parse("2026-12-01T06:05:00.000Z").toISOString()).toBe("2026-12-01T06:05:00.000Z");
    expect(sentAtSchema.parse("2026-12-01T14:05:00+08:00").toISOString()).toBe("2026-12-01T06:05:00.000Z");
    expect(sentAtSchema.parse(new Date("2026-12-01T06:05:00Z")).toISOString()).toBe("2026-12-01T06:05:00.000Z");
  });
  it("refuses free text instead of guessing a date", () => {
    for (const text of ["01/12/2026", "tomorrow", "1 Dec 2026", "2026-12-01", "banana 14:05", "2026-13-45T25:61"]) {
      expect(sentAtSchema.safeParse(text).success, text).toBe(false);
    }
  });
  it("says 'Enter a time like 14:30 or 2:30pm.' for a real date with an unreadable time, and asks for both otherwise", () => {
    const message = (text: string) => sentAtSchema.safeParse(text).error?.issues[0]?.message;
    expect(message("2026-12-01Tabc")).toBe("Enter a time like 14:30 or 2:30pm.");
    expect(message("2026-12-01T25:99")).toBe("Enter a time like 14:30 or 2:30pm.");
    expect(message("abc")).toBe("Enter a real date, like 15 Mar 2027, and a time like 14:30 or 2:30pm.");
    expect(message("abc abc")).toBe("Enter a real date, like 15 Mar 2027, and a time like 14:30 or 2:30pm.");
  });
});
