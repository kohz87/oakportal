import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RulesAnswerType } from "./RulesAnswerType";

describe("RulesAnswerType", () => {
  it("posts the answer type as inputType with the current one selected", () => {
    const out = renderToStaticMarkup(<RulesAnswerType value="email" />);
    expect(out).toContain('name="inputType"');
    expect(out).toContain('value="email" selected=""');
  });
});
