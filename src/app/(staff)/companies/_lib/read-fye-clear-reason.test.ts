import { describe, expect, it } from "vitest";
import { readFyeClearReason } from "./read-fye-clear-reason";

describe("readFyeClearReason", () => {
  it("returns the trimmed reason", () => {
    const data = new FormData();
    data.set("fyeClearReason", "  Not confirmed  ");
    expect(readFyeClearReason(data)).toBe("Not confirmed");
  });
  it("returns nothing for a blank or missing box", () => {
    const data = new FormData();
    expect(readFyeClearReason(data)).toBeUndefined();
    data.set("fyeClearReason", "   ");
    expect(readFyeClearReason(data)).toBeUndefined();
  });
});
