import { describe, expect, it } from "vitest";
import { findDeadRefs } from "./find-dead-refs";

describe("findDeadRefs", () => {
  // domutils 4.0.2 read the text with one call inside another for each mark, and ran out of stack from about 5,000 of them.
  it("reads a text whose marks stand thousands deep in each other", () => {
    const deep = "<p>" + "<b>".repeat(10_000) + "ZZ UX TEST [section not used: ZZ Fees]" + "</b>".repeat(10_000) + "</p>";
    expect(findDeadRefs(deep)).toEqual(["section not used: ZZ Fees"]);
  });
});
