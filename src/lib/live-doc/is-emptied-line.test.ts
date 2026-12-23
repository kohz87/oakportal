import { describe, expect, it } from "vitest";
import { isEmptiedLine } from "./is-emptied-line";

const under = { style: "single", size: 0.5, gap: 1 };

describe("the paragraph left when somebody took the text of a section away", () => {
  it("prints nothing, whatever its spacing, unless it is a place to sign or room left on purpose", () => {
    for (const look of [null, { before: 12 }, { line: { kind: "times", value: 1.5 } }]) expect(isEmptiedLine({ type: "paragraph", attrs: { look } })).toBe(true);
    for (const look of [{ under }, { over: under }, { room: true }]) expect(isEmptiedLine({ type: "paragraph", attrs: { look } })).toBe(false);
    expect(isEmptiedLine({ type: "paragraph", content: [{ type: "text", text: "ZZ" }] })).toBe(false);
  });
});
