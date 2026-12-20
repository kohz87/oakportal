import { describe, expect, it } from "vitest";
import { groupPublicFields } from "./group-public-fields";
import type { PublicFormField } from "./public-form-view";

const field = (over: Partial<Omit<PublicFormField, "validation">> & { validation?: unknown }): PublicFormField => ({
  id: "id-" + (over.key ?? "x"),
  key: "x",
  type: "SHORT_TEXT",
  label: null,
  helpText: null,
  placeholder: null,
  isRequired: false,
  hideLabel: false,
  isReadOnly: false,
  isIdNumber: false,
  condition: null,
  options: [],
  ...over,
}) as PublicFormField;
const start = field({ key: "dirs", type: "PAGE_BREAK", inputType: "repeat_start" });
const end = field({ key: "dirs_end", type: "PAGE_BREAK", inputType: "repeat_end" });

describe("groupPublicFields", () => {
  it("keeps every question as its own item when there are no sections", () => {
    const items = groupPublicFields([field({ key: "a" }), field({ key: "b" })]);
    expect(items.map((item) => (item.kind === "field" ? item.field.key : "section"))).toEqual(["a", "b"]);
  });

  it("makes one section item between two questions", () => {
    const items = groupPublicFields([field({ key: "a" }), start, field({ key: "name" }), end, field({ key: "b" })]);
    expect(items.map((item) => (item.kind === "field" ? item.field.key : "section:" + item.section.start.key))).toEqual(["a", "section:dirs", "b"]);
  });

  it("keeps an unclosed section as one item", () => {
    const items = groupPublicFields([start, field({ key: "name" }), field({ key: "b" })]);
    expect(items).toHaveLength(1);
    expect(items[0]!.kind).toBe("section");
  });

  it("drops a stray end marker", () => {
    const items = groupPublicFields([field({ key: "a" }), end]);
    expect(items.map((item) => (item.kind === "field" ? item.field.key : "section"))).toEqual(["a"]);
  });
});
