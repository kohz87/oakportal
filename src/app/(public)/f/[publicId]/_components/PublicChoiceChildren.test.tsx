import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicChoiceOption as PublicOption } from "@/server/forms/public/to-public-option";
import { PublicChoiceChildren } from "./PublicChoiceChildren";

const field = { key: "PICK" };

function parent(childMode: "single" | "multiple", children: Partial<PublicOption>[]): PublicOption {
  return {
    value: "parent",
    label: "Parent",
    tooltip: null,
    detailHtml: null,
    other: null,
    defaultSelected: false,
    requiredSelected: false,
    condition: null,
    childMode,
    children: children.map((child, i) => ({
      value: "c" + (i + 1),
      label: "Child " + (i + 1),
      tooltip: null,
      detailHtml: null,
      other: null,
      defaultSelected: false,
      requiredSelected: false,
      condition: null,
      childMode: "multiple",
      children: [],
      ...child,
    })),
  };
}

describe("PublicChoiceChildren", () => {
  it("radio for single mode and checkbox for multiple", () => {
    expect(renderToStaticMarkup(<PublicChoiceChildren field={field} option={parent("single", [{}])} optionIndex={0} />)).toContain('type="radio"');
    expect(renderToStaticMarkup(<PublicChoiceChildren field={field} option={parent("multiple", [{}])} optionIndex={0} />)).toContain('type="checkbox"');
  });

  it("defaults checked when there is no draft", () => {
    const markup = renderToStaticMarkup(<PublicChoiceChildren field={field} option={parent("multiple", [{ defaultSelected: true }])} optionIndex={0} />);
    expect(markup).toContain("checked");
  });

  it("a draft entry overrides the defaults", () => {
    const markup = renderToStaticMarkup(
      <PublicChoiceChildren field={field} option={parent("multiple", [{ defaultSelected: true }, {}])} optionIndex={0} entry={{ value: "parent", children: ["c2"] }} />,
    );
    expect(markup.split("checked").length - 1).toBe(1);
  });

  it("locked child is disabled and ticked", () => {
    const markup = renderToStaticMarkup(<PublicChoiceChildren field={field} option={parent("multiple", [{ requiredSelected: true }])} optionIndex={0} />);
    expect(markup).toContain("disabled");
    expect(markup).toContain("checked");
  });

  it("child detail box named by indexes", () => {
    const markup = renderToStaticMarkup(
      <PublicChoiceChildren field={field} option={parent("multiple", [{ other: { label: "Say more", placeholder: null } }])} optionIndex={3} />,
    );
    expect(markup).toContain('name="detail:PICK:3:0"');
  });
});
