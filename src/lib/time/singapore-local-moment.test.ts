import { describe, expect, it } from "vitest";
import { singaporeLocalMoment } from "./singapore-local-moment";

describe("singaporeLocalMoment", () => {
  it("writes the Singapore wall time, whatever the host zone", () => {
    expect(singaporeLocalMoment(new Date("2026-12-01T06:05:30Z"))).toBe("2026-12-01T14:05");
  });
  it("rolls into the next Singapore day", () => {
    expect(singaporeLocalMoment(new Date("2026-12-31T17:30:00Z"))).toBe("2027-01-01T01:30");
  });
});
