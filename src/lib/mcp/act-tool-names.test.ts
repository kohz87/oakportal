import { describe, expect, it } from "vitest";
import { ACT_TOOL_NAMES, CLIENT_ACT_TOOL_NAMES, INTERNAL_ACT_TOOL_NAMES } from "./act-tool-names";

describe("act tool names", () => {
  it("puts every act tool in exactly one of the client and internal lists", () => {
    const listed = [...CLIENT_ACT_TOOL_NAMES, ...INTERNAL_ACT_TOOL_NAMES];
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual([...ACT_TOOL_NAMES].sort());
  });
});
