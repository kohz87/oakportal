import { describe, expect, it } from "vitest";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { toPublicOptions } from "./to-public-options";

function choice(over: Partial<FieldChoice> & { value: string; label: string }): FieldChoice {
  return {
    defaultSelected: false,
    requiredSelected: false,
    bodyHtml: null,
    tooltipText: null,
    allowTextInput: false,
    textInputLabel: null,
    textInputPlaceholder: null,
    childSelectionMode: "multiple",
    childOptions: [],
    condition: null,
    stored: { value: over.value, secret: "kept only in the stored entry" },
    ...over,
  };
}

describe("toPublicOptions", () => {
  it("plain option has no extras", () => {
    expect(toPublicOptions([choice({ value: "a", label: "A" })])).toEqual([
      {
        value: "a",
        label: "A",
        tooltip: null,
        detailHtml: null,
        other: null,
        defaultSelected: false,
        requiredSelected: false,
        condition: null,
        childMode: "multiple",
        children: [],
      },
    ]);
  });

  it("detail html is sanitised (script tag removed)", () => {
    const [option] = toPublicOptions([choice({ value: "a", label: "A", bodyHtml: "<p>Hi</p><script>alert(1)</script>" })]);
    expect(option?.detailHtml).toContain("<p>Hi</p>");
    expect(option?.detailHtml).not.toContain("script");
  });

  it("Other box carries label and placeholder", () => {
    const [option] = toPublicOptions([
      choice({ value: "o", label: "Other", allowTextInput: true, textInputLabel: "Tell us", textInputPlaceholder: "Made up" }),
    ]);
    expect(option?.other).toEqual({ label: "Tell us", placeholder: "Made up" });
  });

  it('label falls back to "Please specify"', () => {
    const [option] = toPublicOptions([choice({ value: "o", label: "Other", allowTextInput: true })]);
    expect(option?.other?.label).toBe("Please specify");
  });

  it("children are mapped one level", () => {
    const [option] = toPublicOptions([
      choice({ value: "p", label: "Parent", childOptions: [choice({ value: "c", label: "Child", defaultSelected: true })] }),
    ]);
    expect(option?.children).toEqual([
      expect.objectContaining({ value: "c", label: "Child", defaultSelected: true, children: [] }),
    ]);
  });

  it("the stored entry is never copied", () => {
    const [option] = toPublicOptions([choice({ value: "a", label: "A" })]);
    expect(JSON.stringify(option)).not.toContain("kept only in the stored entry");
  });
});
