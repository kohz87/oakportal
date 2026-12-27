import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { PreviewWithSections } from "./PreviewWithSections";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

describe("PreviewWithSections", () => {
  const rule = { field: "nominee", op: "equals", value: "Yes" } as const;
  const sections = [newSectionAttrs("a", "Opening", "required"), { ...newSectionAttrs("b", "Nominee", "off"), rule }, newSectionAttrs("c", "Bank", "on")];
  const byRule: SectionDecision[] = [{ id: "a", on: true, by: "required" }, { id: "b", on: true, by: "rule", askField: null }, { id: "c", on: true, by: "default", askField: null }];
  const draw = (decisions = byRule, names?: Record<string, string>) => {
    slots.next = 0;
    return PreviewWithSections({ href: "/preview", sections, decisions, names });
  };
  const boxes = () => findElements(draw(), (element) => element.type === "input");
  const link = () => findElements(draw(), (element) => element.type === "a")[0]!.props.href as string;
  beforeEach(() => void (slots.values.length = 0));

  // Regression: a section its rule turns on showed its default (unticked), so turning it off took two clicks.
  it("starts with what the rules give, one click changes it, and the preview prints what is ticked", () => {
    expect(boxes().map((box) => [box.props.checked, box.props.disabled])).toEqual([[true, true], [true, false], [true, false]]);
    expect(link()).toBe("/preview?on=b&on=c");
    (boxes()[1]!.props.onChange as (event: object) => void)({ target: { checked: false } });
    expect(boxes().map((box) => box.props.checked)).toEqual([true, false, true]);
    expect(link()).toBe("/preview?off=b&on=c");
  });

  it("names the field of a rule as the template does", () => {
    const html = renderToStaticMarkup(<>{findElements(draw([byRule[0]!, { id: "b", on: false, by: "default", askField: "nominee" }, byRule[2]!], { nominee: "Stands in for" }), (element) => element.props.className === "list" || element.props.className === "foot-note")}</>);
    expect(html).toContain("on when Stands in for is Yes");
    expect(html).toContain("no answer for Stands in for, so");
    expect(html).not.toContain("Nominee is");
  });

  it("says when the sample company has no answer for a rule", () => {
    const notes = (decisions: SectionDecision[]) => findElements(draw(decisions), (element) => element.props.className === "foot-note").map((note) => renderToStaticMarkup(note));
    expect(notes(byRule).join()).toContain("starts as the rule decides");
    expect(notes([byRule[0]!, { id: "b", on: false, by: "default", askField: "nominee" }, byRule[2]!]).join()).toContain("The sample company has no answer for Nominee, so");
  });
});
