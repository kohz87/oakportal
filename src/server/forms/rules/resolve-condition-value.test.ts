// A rule's answer is stored as the choice's value, whether the builder sent the value or the wording of the choice.
import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { resolveConditionValue } from "@/server/forms/rules/resolve-condition-value";

const single = (options: unknown) => ({ type: "SINGLE_CHOICE", options });
const DECLARE = single([{ label: "I do not confirm", value: "No" }]);

describe("resolveConditionValue", () => {
  it("keeps a stored value as it is", () => {
    expect(resolveConditionValue(DECLARE, "No")).toBe("No");
  });

  it("turns the wording of a choice into its stored value", () => {
    expect(resolveConditionValue(DECLARE, "I do not confirm")).toBe("No");
  });

  it("refuses text that is neither a value nor the wording of a choice", () => {
    const attempt = () => resolveConditionValue(DECLARE, "Maybe");
    expect(attempt).toThrow(ValidationError);
    expect(attempt).toThrow("Choose one of that question's choices.");
  });

  it("accepts a bare list of strings", () => {
    expect(resolveConditionValue(single(["Yes", "No"]), "Yes")).toBe("Yes");
  });

  it("returns the text unchanged when there are no choices", () => {
    expect(resolveConditionValue(single(null), "Anything at all")).toBe("Anything at all");
    expect(resolveConditionValue(single([]), "Anything at all")).toBe("Anything at all");
  });

  it("keeps typed text on a question that is not a choice question, even with a leftover list", () => {
    expect(resolveConditionValue({ type: "SHORT_TEXT", options: ["Yes", "No"] }, "Maybe")).toBe("Maybe");
  });

  it("finds a choice whose stored value has padding and keeps it trimmed, as a client's answer arrives", () => {
    expect(resolveConditionValue(single([{ label: "Main board", value: " MB " }]), "MB")).toBe("MB");
    expect(resolveConditionValue(single([{ label: "Main board", value: " MB " }]), "Main board")).toBe("MB");
  });

  it("finds a choice whose wording has a line break, by the text a post carries with CRLF", () => {
    expect(resolveConditionValue(single([{ label: "Line one\nline two" }]), "Line one\r\nline two")).toBe("Line one\nline two");
  });

  it("prefers a value match over a wording match", () => {
    const options = single([
      { label: "Yes", value: "No" },
      { label: "No", value: "Yes" },
    ]);
    expect(resolveConditionValue(options, "No")).toBe("No");
  });

  it("refuses wording shared by two different choices as ambiguous", () => {
    const options = single([
      { label: "Other", value: "a" },
      { label: "Other", value: "b" },
    ]);
    expect(() => resolveConditionValue(options, "Other")).toThrow(ValidationError);
  });
});
