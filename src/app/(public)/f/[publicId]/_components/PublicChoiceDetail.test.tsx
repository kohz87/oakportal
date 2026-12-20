import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublicChoiceDetail } from "./PublicChoiceDetail";

const field = { key: "PICK" };
const option = { value: "other", label: "Other", other: { label: "Tell us more", placeholder: "Made up" } };

describe("PublicChoiceDetail", () => {
  it("uses the stored label", () => {
    expect(renderToStaticMarkup(<PublicChoiceDetail field={field} optionIndex={0} option={option} text="" />)).toContain('<span class="pub-opt-detail-label">Tell us more</span>');
  });

  it("falls back to Please specify", () => {
    const markup = renderToStaticMarkup(<PublicChoiceDetail field={field} optionIndex={0} option={{ ...option, other: null }} text="" />);
    expect(markup).toContain('<span class="pub-opt-detail-label">Please specify</span>');
  });

  it("name is by option index", () => {
    expect(renderToStaticMarkup(<PublicChoiceDetail field={field} optionIndex={2} option={option} text="" />)).toContain('name="detail:PICK:2"');
    expect(renderToStaticMarkup(<PublicChoiceDetail field={field} optionIndex={2} childIndex={1} option={option} text="" />)).toContain(
      'name="detail:PICK:2:1"',
    );
  });

  it("prefilled from the draft", () => {
    expect(renderToStaticMarkup(<PublicChoiceDetail field={field} optionIndex={0} option={option} text="Made up note" />)).toContain("Made up note");
  });

  it("shows the label as visible text above the box, and as the hint when there is no placeholder", () => {
    const markup = renderToStaticMarkup(<PublicChoiceDetail field={field} optionIndex={0} option={{ ...option, other: { label: "Tell us more", placeholder: null } }} text="" />);
    expect(markup).toMatch(/<label[^>]*><span class="pub-opt-detail-label">Tell us more<\/span><textarea[^>]*placeholder="Tell us more"/);
  });
});
