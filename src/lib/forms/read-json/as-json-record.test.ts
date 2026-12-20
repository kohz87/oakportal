import { describe, expect, it } from "vitest";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";

describe("asJsonRecord", () => {
  it("returns a plain record as it is", () => {
    const record = { a: 1, b: "two" };
    expect(asJsonRecord(record)).toBe(record);
  });

  it.each([undefined, null, "text", 42, true, [], [{ a: 1 }]])("gives an empty record for %j", (raw) => {
    expect(asJsonRecord(raw)).toEqual({});
  });
});
