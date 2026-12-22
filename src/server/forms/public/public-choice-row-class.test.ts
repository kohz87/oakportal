import { describe, expect, it } from "vitest";
import { publicChoiceRowClass } from "./public-choice-row-class";

describe("publicChoiceRowClass", () => {
  it("inline-right choice gets the inline class", () => {
    expect(publicChoiceRowClass({ type: "SINGLE_CHOICE", choice: { inlineRight: true } })).toBe("pub-row pub-row-inline");
  });

  it("a narrow question (25% or 33%) stacks: there is no room for a label column beside the choices", () => {
    for (const layoutWidth of [25, 33]) expect(publicChoiceRowClass({ type: "SINGLE_CHOICE", layoutWidth, choice: { inlineRight: true } })).toBe("pub-row");
  });

  it("50% and wider stays side by side", () => {
    for (const layoutWidth of [50, 66, 75, 100]) expect(publicChoiceRowClass({ type: "MULTIPLE_CHOICE", layoutWidth, choice: { inlineRight: true } })).toBe("pub-row pub-row-inline");
  });

  it("a text question never does", () => {
    expect(publicChoiceRowClass({ type: "TEXT", choice: { inlineRight: true } })).toBe("pub-row");
  });
});
