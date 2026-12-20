import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicFormStopBlock } from "./PublicFormStopBlock";

describe("PublicFormStopBlock", () => {
  const out = renderToStaticMarkup(<PublicFormStopBlock>Please call the office first.</PublicFormStopBlock>);

  it("is an alert", () => {
    expect(out).toContain('role="alert"');
  });

  it("shows its message and the note", () => {
    expect(out).toContain("Please call the office first.");
    expect(out).toContain("You cannot go on while this message shows.");
  });

  it("shows the warning icon", () => {
    expect(out).toContain("<svg");
  });
});
