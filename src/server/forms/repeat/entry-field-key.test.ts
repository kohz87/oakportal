import { describe, expect, it } from "vitest";
import { entryFieldKey } from "./entry-field-key";

describe("entryFieldKey", () => {
  it("joins field key and 0-based entry index with #", () => {
    expect(entryFieldKey("name", 0)).toBe("name#0");
    expect(entryFieldKey("id_number", 49)).toBe("id_number#49");
  });
});
