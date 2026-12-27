import { describe, expect, it } from "vitest";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { makeLiveExample } from "../../../../../../tests/helpers/make-live-example";
import { sameShown } from "./same-shown";

const live = (value: string, at: string, text = "ZZ words") => {
  const made = makeLiveExample({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("one", "ZZ", "required"), content: [{ type: "paragraph", content: [{ type: "text", text }] }, { type: "paragraph", content: [{ type: "text", text: "{{at}}" }] }] }] }, { at: value });
  return { ...made, state: { ...made.state, fields: { at: { ...made.state.fields.at!, at } } } };
};

describe("sameShown", () => {
  it("does not mind when a value was read, only what it is", () => {
    expect(sameShown(live("1 ZZ Road", "2026-12-23T01:00:00Z"), live("1 ZZ Road", "2026-12-23T02:00:00Z"))).toBe(true);
    // A question may itself be called "at".
    expect(sameShown(live("1 ZZ Road", "2026-12-23T01:00:00Z"), live("2 ZZ Road", "2026-12-23T01:00:00Z"))).toBe(false);
    expect(sameShown(live("1 ZZ Road", "2026-12-23T01:00:00Z"), live("1 ZZ Road", "2026-12-23T01:00:00Z", "ZZ other words"))).toBe(false);
  });
});
