import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicChoiceOption as PublicOption } from "@/server/forms/public/to-public-option";
import { PublicChoiceOption } from "./PublicChoiceOption";

describe("PublicChoiceOption", () => {
  const field = { key: "PICK" };

  function option(over: Partial<PublicOption> = {}): PublicOption {
    return {
      value: "alpha",
      label: "Alpha",
      tooltip: null,
      detailHtml: null,
      other: null,
      defaultSelected: false,
      requiredSelected: false,
      condition: null,
      childMode: "multiple",
      children: [],
      ...over,
    };
  }

  function html(props: Partial<Parameters<typeof PublicChoiceOption>[0]> & { option: PublicOption }): string {
    return renderToStaticMarkup(
      <PublicChoiceOption field={field} index={0} multiple={false} layout="list" {...props} />,
    );
  }

  it("radio for single and checkbox for multiple", () => {
    expect(html({ option: option() })).toContain('type="radio"');
    expect(html({ option: option(), multiple: true })).toContain('type="checkbox"');
  });

  it("checked from the draft entry", () => {
    expect(html({ option: option(), entry: "alpha" })).toContain("checked");
    expect(html({ option: option(), hasDraft: true })).not.toContain("checked");
  });

  it("locked option is disabled, checked and says Required", () => {
    const markup = html({ option: option({ requiredSelected: true }), multiple: true });
    expect(markup).toContain("disabled");
    expect(markup).toContain("checked");
    expect(markup).toContain("(Required)");
  });

  it("tooltip button has an accessible name", () => {
    expect(html({ option: option({ tooltip: "Made up tip" }) })).toContain('aria-label="More about Alpha"');
  });

  it("detail html renders sanitised", () => {
    const markup = html({ option: option({ detailHtml: "<p>Made up detail</p>" }) });
    expect(markup).toContain("<p>Made up detail</p>");
  });

  it("Other box exists with the right label", () => {
    const markup = html({ option: option({ other: { label: "Tell us", placeholder: null } }) });
    expect(markup).toContain('<span class="pub-opt-detail-label">Tell us</span>');
    expect(markup).toContain('placeholder="Tell us"');
  });

  it("renders no empty block for an option with no Other box and no nested choices", () => {
    expect(html({ option: option() })).not.toContain("pub-opt-more");
    expect(html({ option: option({ other: { label: "Tell us", placeholder: null } }) })).toContain("pub-opt-more");
  });

  it("rule attribute is present only with a rule", () => {
    expect(html({ option: option() })).not.toContain("data-option-rule");
    expect(html({ option: option({ condition: { fieldKey: "X", equals: "y" } }) })).toContain("data-option-rule=");
  });

  it("pill class in buttons layout", () => {
    expect(html({ option: option(), layout: "buttons" })).toContain("pub-opt-pill");
    expect(html({ option: option() })).not.toContain("pub-opt-pill");
  });

  it("works with no script (server render has all inputs)", () => {
    const markup = html({ option: option({ children: [] }) });
    expect(markup).toContain('name="answer:PICK"');
    expect(markup).toContain('value="alpha"');
  });
});
