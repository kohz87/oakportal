import { describe, expect, it } from "vitest";
import { columnClass } from "./column-class";

describe("columnClass", () => {
  it("adds the width class so Sent stays on one line and Summary takes the rest", () => {
    expect(columnClass({ key: "when", label: "Sent", width: "nowrap" })).toBe("w-nowrap");
    expect(columnClass({ key: "summary", label: "Summary", width: "grow" })).toBe("w-grow");
  });
  it("keeps the numeric class and returns nothing for a plain column", () => {
    expect(columnClass({ key: "x", label: "X", numeric: true, width: "nowrap" })).toBe("num w-nowrap");
    expect(columnClass({ key: "x", label: "X" })).toBeUndefined();
  });
});
