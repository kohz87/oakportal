import { describe, expect, it } from "vitest";
import { defaultColumnKeys } from "./default-column-keys";

describe("defaultColumnKeys", () => {
  it("leaves out columns that are hidden by default", () => {
    const columns = [
      { key: "a", label: "A", required: true, defaultHidden: true },
      { key: "b", label: "B" },
      { key: "c", label: "C", defaultHidden: true },
    ];
    expect(defaultColumnKeys(columns)).toEqual(["a", "b"]);
  });
});
