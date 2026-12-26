import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../tests/helpers/make-live-example";
import { HIDDEN_CONTACT_VALUE } from "../hidden-contact-value";
import { liveSectionRows } from "./live-section-rows";
import { switchLiveSection } from "./switch-live-section";

const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const example = (nominee: string, numbered = false) =>
  makeLiveExample({ type: "doc", content: [
    { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ First", "on"), use: "required" }, content: [line("ZZ {{nominee}}")] },
    { type: "oakSection", attrs: { ...newSectionAttrs("b", "ZZ Second", "off"), numbered, rule: { field: "nominee", op: "equals", value: "Yes" } }, content: [line("ZZ")] },
  ] }, { nominee });
const about = (live: ReturnType<typeof example>) => liveSectionRows(live)[1]!.about;

// Regression of the join: the list of a document had lost why a section its rule decided is on or off.
describe("the quiet line under a section that a rule decided", () => {
  it("names the answer, for one that is on and one that is off", () => {
    expect(about(example("Yes"))).toMatch(/^By rule: .+ is Yes$/);
    expect(about(example("No"))).toMatch(/^By rule: .+ is No$/);
    expect(about(example("No", true))).toMatch(/^By rule: .+ is No$/);
  });
  it("stays one short line for a long answer, and says nothing without one", () => {
    const long = about(example("ZZ long answer\n" + "🙂".repeat(200)));
    expect(long).not.toContain("\n");
    expect([...long].length).toBeLessThan(110);
    expect(long.isWellFormed()).toBe(true);
    expect(about(example(""))).toBe("Off");
  });
  it("tells no contact detail this person may not read", () => {
    const said = about(example(HIDDEN_CONTACT_VALUE));
    expect(said).toContain("Decided by a contact you can’t see");
    expect(said).not.toContain(HIDDEN_CONTACT_VALUE);
  });
  it("says no rule once a person switched it, nor on a section without one", () => {
    expect(about(switchLiveSection(example("Yes"), "b", false))).toBe("Off");
    expect(liveSectionRows(example("Yes"))[0]!.about).toBe("");
  });
});
