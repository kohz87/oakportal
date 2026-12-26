import { expect, it } from "vitest";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { wordingNeeds } from "./wording-needs";

const live = makeLiveExample({ type: "doc", content: [{ type: "paragraph" }, { type: "oakSection", attrs: { ...newSectionAttrs("a", "ZZ", "on"), repeat: "directors" }, content: [{ type: "paragraph", content: [{ type: "text", text: "{{director.name}}" }] }] }] }, { "repeat.directors": [{ key: "officer:a", values: { "director.name": "ZZ A" } }] });

// Regression: a document that prints a list of people said "No blanks" with nobody in the list.
it("names a list of people with nobody in it, once, and only while its section is on", () => {
  expect(wordingNeeds(live)).toEqual([]);
  const nobody = removePerson(live, "repeat.directors", "officer:a");
  expect(wordingNeeds(nobody)).toEqual(["Nobody is listed under Directors."]);
  expect(wordingNeeds(nobody, ["Choose who to list under Directors for ZZ Kopi."])).toEqual([]);
  expect(wordingNeeds(toggleSection(nobody, "a", false, "person"))).toEqual([]);
});
