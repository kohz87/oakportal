import { expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { livePeopleLists } from "./live-people-lists";
import { peopleInSections } from "./people-in-sections";

const each = (id: string, attrs: object = {}): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), repeat: "directors", ...attrs }, content: [{ type: "paragraph", content: [{ type: "text", text: "{{director.name}}" }] }] });
const placed = (content: TiptapNode[]) => {
  const live = makeLiveExample({ type: "doc", content }, { "repeat.directors": [{ key: "officer:a", idKey: null, fromContacts: false, values: { "director.name": "ZZ Tan" } }] });
  const lists = livePeopleLists(live.state, {});
  expect(lists).toHaveLength(1);
  return [...peopleInSections(live, lists)].map(([row, all]) => [row, all.map(({ list }) => list)]);
};

it("a list stands under the one section that prints it", () => {
  expect(placed([each("a")])).toEqual([["a", ["repeat.directors"]]]);
});

it("a list that two sections print stands under neither: a switch there takes somebody out of both", () => {
  expect(placed([each("a"), each("b")])).toEqual([]);
});
