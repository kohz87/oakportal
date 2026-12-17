import { describe, expect, it } from "vitest";
import { isDateKey } from "./is-date-key";

describe("isDateKey", () => {
  it("spots keys that ask for a day", () => {
    expect(isDateKey("custom.agm_date")).toBe(true);
    expect(isDateKey("lastAgmDate")).toBe(true);
    expect(isDateKey("date")).toBe(true);
  });
  it("leaves other keys alone", () => {
    expect(isDateKey("custom.agm_time")).toBe(false);
    expect(isDateKey("custom.update")).toBe(false);
    expect(isDateKey("custom.agm_venue")).toBe(false);
  });
});
