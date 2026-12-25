import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RepeatSectionForm } from "./RepeatSectionForm";

vi.mock("../actions/save-repeat-section-action", () => ({ saveRepeatSectionAction: vi.fn() }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: () => ({
    state: { ok: false, error: "Check the boxes marked below.", fieldErrors: { maxItems: ["The most cannot be less than the fewest."], totalTarget: ["Enter a number above 0, or leave it blank."] } },
    blocked: false,
    formProps: {},
  }),
}));

const settings = { minItems: 3, maxItems: 2, addLabel: "Add row", itemLabel: null, total: { fieldKey: "gone", label: "Total", suffix: "", target: null } };

describe("RepeatSectionForm after a refused save", () => {
  it("shows each message beside its own box", () => {
    const html = renderToStaticMarkup(<RepeatSectionForm formId="f" fieldId="dirs" version="v1" title="Directors" settings={settings} members={[]} storedTotalKey="gone" />);
    expect(html).toContain("The most cannot be less than the fewest.");
    expect(html).toContain("Enter a number above 0, or leave it blank.");
    expect(html.indexOf('name="maxItems"')).toBeLessThan(html.indexOf('data-field-error="maxItems"'));
    expect(html.indexOf('name="totalTarget"')).toBeLessThan(html.indexOf('data-field-error="totalTarget"'));
  });

  it("keeps the saved total question as a choice when it is not one of the section's questions", () => {
    const html = renderToStaticMarkup(<RepeatSectionForm formId="f" fieldId="dirs" version="v1" title="Directors" settings={settings} members={[]} storedTotalKey="gone" />);
    expect(html).toContain('value="gone"');
    expect(html).toContain("no longer in this section");
  });
});
