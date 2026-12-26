import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { SectionRepeatFields } from "./SectionRepeatFields";

describe("who a section prints for, in its settings", () => {
  const draw = (attrs: Partial<SectionAttrs>) => renderToStaticMarkup(<SectionRepeatFields attrs={{ ...newSectionAttrs("a", "ZZ Signers", "on"), ...attrs }} onChange={() => undefined} />);
  const chosen = (html: string) => [...html.matchAll(/<option[^>]*selected=""[^>]*>([^<]*)</g)].map((match) => match[1]);

  it("a section that prints once has no question about who it is for", () => {
    expect(chosen(draw({}))).toEqual(["Once"]);
    expect(draw({})).not.toContain("Who it is for");
  });

  it("a rule per person shows as who it is for, also when the section is always on", () => {
    const rule = { field: "director.isCorporate", op: "equals", value: "" } as const;
    for (const use of ["required", "on"] as const) expect(chosen(draw({ use, repeat: "directors", rule }))).toEqual(["For each director", "People only"]);
    expect(chosen(draw({ repeat: "contacts", rule: { field: "contact.role", op: "equals", value: "Agent" } }))).toEqual(["For each contact picked", "only when Role is Agent"]);
  });

  it("says that choosing who it is for replaces a rule that turns the section on", () => {
    expect(draw({ repeat: "directors", rule: { field: "nominee", op: "truthy" } })).toContain("Choosing here replaces the one that turns it on");
  });
});
