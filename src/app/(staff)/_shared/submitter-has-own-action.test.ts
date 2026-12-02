import { describe, expect, it } from "vitest";
import { submitterHasOwnAction } from "./submitter-has-own-action";

const button = (attributes: string[]) => ({ hasAttribute: (name: string) => attributes.includes(name) });

describe("submitterHasOwnAction", () => {
  it("is true for a button with its own formAction (React writes the formaction attribute)", () => {
    expect(submitterHasOwnAction(button(["type", "formaction", "formnovalidate"]))).toBe(true);
  });
  it("is false for an ordinary submit button, and when the form was sent by Enter (no submitter)", () => {
    expect(submitterHasOwnAction(button(["type"]))).toBe(false);
    expect(submitterHasOwnAction(null)).toBe(false);
  });
});
