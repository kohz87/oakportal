import { expect, it } from "vitest";
import { removePerson } from "./people/remove-person";
import { toggleSection } from "./toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeLiveExample } from "../../../tests/helpers/make-live-example";
import { countOpenPoints } from "./count-open-points";
import { openPoints } from "./open-points";
import { openPointsText } from "./open-points-text";

const live = makeLiveExample({ type: "doc", content: [{ type: "paragraph" }, { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "on"), repeat: "directors" }, content: [{ type: "paragraph", content: [{ type: "text", text: "{{director.name}}" }] }] }] }, { "repeat.directors": [{ key: "officer:a", values: { "director.name": "ZZ A" } }] });

// Regression: a document that prints a list of people said "No blanks" with nobody in the list.
it("names a list of people with nobody in it, once, and only while its section is on", () => {
  expect(openPoints(live)).toEqual({ blanks: 0, deadRefs: 0, needs: [] });
  const nobody = removePerson(live, "repeat.directors", "officer:a");
  expect(openPoints(nobody).needs).toEqual(["Nobody is listed under Directors."]);
  expect(openPoints(nobody, ["Choose who to list under Directors for ZZ Kopi."]).needs).toEqual([]);
  expect(openPoints(toggleSection(nobody, "a", false, "person")).needs).toEqual([]);
});

it("counts the blanks first, and what else is open when there is none, a reference to a section that is off too", () => {
  expect(countOpenPoints({ blanks: 2, deadRefs: 1, needs: ["ZZ."] })).toBe(2);
  expect(countOpenPoints({ blanks: 0, deadRefs: 1, needs: ["ZZ."] })).toBe(2);
  expect(countOpenPoints({ blanks: 0, deadRefs: 0, needs: [] })).toBe(0);
  expect(countOpenPoints({ blanks: 0, deadRefs: 0, needs: [], stops: ["ZZ Foot was missing."] })).toBe(1);
  expect(openPointsText({ blanks: 1, deadRefs: 2, needs: ["Nobody is listed under Directors."] })).toBe("1 blank to fill in. 2 references to a section that is off. Nobody is listed under Directors.");
  expect(openPointsText({ blanks: 0, deadRefs: 0, needs: [] })).toBe("");
  // What nobody can fill in or mean so is said first.
  expect(openPointsText({ blanks: 1, deadRefs: 0, needs: [], stops: ["ZZ Foot was missing."] })).toBe("ZZ Foot was missing. 1 blank to fill in.");
});
