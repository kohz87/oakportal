import { describe, expect, it } from "vitest";
import { publicChoiceRowClass } from "./public-choice-row-class";

describe("publicChoiceRowClass", () => {
  it("inline-right choice gets the inline class", () => {
    expect(publicChoiceRowClass({ type: "SINGLE_CHOICE", choice: { inlineRight: true } })).toBe("pub-row pub-row-inline");
  });

  it("a text question never does", () => {
    expect(publicChoiceRowClass({ type: "TEXT", choice: { inlineRight: true } })).toBe("pub-row");
  });
});
