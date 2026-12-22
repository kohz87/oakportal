import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { sectionPlan } from "../_lib/section-plan";
import type { WizardTemplate } from "../_lib/wizard-types";
import { ReviewSectionsCard } from "./ReviewSectionsCard";
import { SectionsCard, type SectionsCardProps } from "./SectionsCard";
import { SectionTickRow } from "./SectionTickRow";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});

const NONE = { batch: {}, companies: {} };
const template: WizardTemplate = {
  id: "t1", name: "ZZ UX TEST AGM", category: "MINUTES", placeholderKeys: [], fieldSpecs: [], wordTemplate: false, wordFileMissing: false, uses: [],
  sections: [
    { attrs: newSectionAttrs("open", "Opening", "required") },
    { attrs: newSectionAttrs("fees", "Fees", "on") },
    { attrs: { ...newSectionAttrs("nominee", "Nominee director", "off"), rule: { field: "has_nominee", op: "equals", value: "Yes" } } },
  ],
};
const all = [{ id: "a", name: "ZZ A", uen: "1" }, { id: "b", name: "ZZ B", uen: "2" }];

describe("SectionsCard", () => {
  function props(ticks: SectionsCardProps["ticks"] = NONE, companies = all): SectionsCardProps {
    const plan = sectionPlan({ templates: [template], companyIds: companies.map(({ id }) => id), ticks, shared: {}, loaded: { b: { t1: { has_nominee: "Yes" } } } });
    return { template, companies, plan, ticks, loading: false, error: null, labelOf: () => "Nominee needed", onChange: vi.fn() };
  }
  const rows = (input: SectionsCardProps) => {
    hooks.next = 0;
    hooks.slots.length = 0;
    return findElements(SectionsCard(input), (element) => element.type === SectionTickRow).map((element) => element.props as unknown as { on: boolean; mixed?: boolean; reason: string; onChange: (on: boolean) => void });
  };

  it("shows the batch's ticks, a ruled section as decided per company, and one line per company", () => {
    expect(rows(props()).map(({ on, mixed, reason }) => [on, mixed, reason])).toEqual([[true, false, "Required"], [true, false, "Template default"], [true, true, "Decided for each company by Nominee needed"]]);
    const html = renderToStaticMarkup(<SectionsCard {...props({ batch: {}, companies: { a: { t1: { fees: false } } } })} />);
    expect(html).toContain("<b>ZZ A</b><span>Without Fees.</span>");
    expect(html).toContain("<b>ZZ B</b><span>With Nominee director (rule).</span>");
    expect(html).toContain('aria-label="Change sections for ZZ A"');
    expect(html).not.toContain("Use the rule");
  });

  it("offers the rule again once a ruled section is ticked for the batch", () => {
    const input = props({ batch: { t1: { nominee: false } }, companies: {} });
    expect(rows(input)[2]).toMatchObject({ on: false, mixed: false, reason: "Your tick for the batch" });
    expect(renderToStaticMarkup(<SectionsCard {...input} />)).toContain('aria-label="Use the rule for Nominee director"');
  });

  it("with one company shows its own result, no list, and a tick replaces its older own tick", () => {
    const input = props({ batch: {}, companies: { b: { t1: { fees: false } } } }, [all[1]!]);
    const list = rows(input);
    expect(list.map(({ on, reason }) => [on, reason])).toEqual([[true, "Required"], [false, "Your tick"], [true, "By rule: on when Nominee needed is Yes"]]);
    list[1]!.onChange(true);
    expect(input.onChange).toHaveBeenCalledWith({ batch: { t1: { fees: true } }, companies: {} });
    expect(renderToStaticMarkup(<SectionsCard {...input} />)).not.toContain("Each line shows");
  });

  it("shows nothing for a template without sections", () => {
    expect(renderToStaticMarkup(<SectionsCard {...props()} template={{ ...template, sections: undefined }} />)).toBe("");
  });

  it("the review lists each company's sections", () => {
    const html = renderToStaticMarkup(<ReviewSectionsCard plan={props().plan} companies={all} />);
    expect(html).toContain("<span>With: Opening, Fees</span><span>Left out: Nominee director</span>");
    expect(html).toContain("<span>With: Opening, Fees, Nominee director</span></span>");
  });
});
