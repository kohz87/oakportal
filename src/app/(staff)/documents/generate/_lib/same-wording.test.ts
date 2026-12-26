import { expect, it } from "vitest";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { sameWording } from "./same-wording";

const doc: TiptapNode = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ {{company.name}}" }] }] };
const live = makeLiveExample(doc, { company: { name: "ZZ One" } });
const later = { ...live, state: { ...live.state, fields: Object.fromEntries(Object.entries(live.state.fields).map(([key, field]) => [key, { ...field, at: "2026-12-26T01:00:00.000Z" }])) } };

it("read at another time, a wording is the same; with another word or value it is not", () => {
  expect(Object.keys(live.state.fields)).toHaveLength(1);
  expect(sameWording(live, later)).toBe(true);
  expect(sameWording(live, { ...later, doc: { type: "doc", content: [] } })).toBe(false);
  expect(sameWording(live, makeLiveExample(doc, { company: { name: "ZZ Two" } }))).toBe(false);
});
