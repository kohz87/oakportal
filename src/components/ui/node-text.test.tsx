import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { nodeText } from "./node-text";

describe("nodeText", () => {
  it("reads text, numbers and nested pieces", () => {
    expect(nodeText("Kopi")).toBe("Kopi");
    expect(nodeText(12)).toBe("12");
    expect(nodeText(createElement("a", { href: "/x" }, "Kopi ", createElement("b", null, "Pte")))).toBe("Kopi Pte");
    expect(nodeText(["a", null, "b"])).toBe("ab");
  });
  it("gives empty text for nothing", () => {
    expect(nodeText(null)).toBe("");
    expect(nodeText(false)).toBe("");
  });
});
