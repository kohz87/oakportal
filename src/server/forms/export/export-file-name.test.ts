import { describe, expect, it } from "vitest";
import { exportFileName } from "./export-file-name";

describe("exportFileName", () => {
  it("dates the file by its Singapore day, not the server day", () => {
    // 2026-12-19 17:30 UTC is 2026-12-20 01:30 in Singapore.
    expect(exportFileName("harbourline-intake", new Date("2026-12-19T17:30:00Z"))).toBe("harbourline-intake-responses-2026-12-20.xlsx");
  });

  it("cleans the slug and falls back to form", () => {
    expect(exportFileName("  Q1 / Intake!! ", new Date("2026-12-19T00:00:00Z"))).toBe("q1-intake-responses-2026-12-19.xlsx");
    expect(exportFileName("!!!", new Date("2026-12-19T00:00:00Z"))).toBe("form-responses-2026-12-19.xlsx");
  });
});
