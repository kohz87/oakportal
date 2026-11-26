import { describe, expect, it } from "vitest";
import { parseIdList } from "./parse-id-list";

describe("parseIdList", () => {
  it("reads a list of ids", () => {
    expect(parseIdList('["s1","s2"]')).toEqual(["s1", "s2"]);
  });

  it("returns null for anything else", () => {
    expect(parseIdList(undefined)).toBeNull();
    expect(parseIdList("not json")).toBeNull();
    expect(parseIdList('{"a":1}')).toBeNull();
    expect(parseIdList('[1,2]')).toBeNull();
  });
});
