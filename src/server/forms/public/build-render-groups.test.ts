import { describe, expect, it } from "vitest";
import type { PublicFormField } from "./public-form-view";
import { buildRenderGroups } from "./build-render-groups";

const HEADING = { key: "h", type: "PARAGRAPH", inputType: "info_heading_2", info: { kind: "heading", level: 2 } } as unknown as PublicFormField;
const INLINE = { key: "note", type: "PARAGRAPH", inputType: "info_text", info: { kind: "text", inline: true } } as unknown as PublicFormField;
const PLAIN = { key: "p", type: "PARAGRAPH", inputType: "info_text", info: { kind: "text", inline: false } } as unknown as PublicFormField;
const SHORT_A = { key: "a", type: "SHORT_TEXT" } as unknown as PublicFormField;
const SHORT_B = { key: "b", type: "SHORT_TEXT" } as unknown as PublicFormField;
const DATE_D = { key: "d", type: "DATE" } as unknown as PublicFormField;
const CHOICE_C = { key: "c", type: "SINGLE_CHOICE" } as unknown as PublicFormField;
const LONG_D = { key: "d", type: "LONG_TEXT" } as unknown as PublicFormField;
const HIDDEN_X = { key: "x", type: "HIDDEN" } as unknown as PublicFormField;
const BREAK = { key: "pb", type: "PAGE_BREAK" } as unknown as PublicFormField;
const REPEAT_START = { key: "start", type: "PAGE_BREAK", inputType: "repeat_start" } as unknown as PublicFormField;
const REPEAT_END = { key: "end", type: "PAGE_BREAK", inputType: "repeat_end" } as unknown as PublicFormField;

function keysOf(items: ReturnType<typeof buildRenderGroups>) {
  return items.map((item) =>
    item.kind === "standalone"
      ? item.field.key
      : `[${item.heading?.key ?? "-"}:${item.fields.map((field) => field.key).join(",")}]`,
  );
}

describe("buildRenderGroups", () => {
  it("returns nothing for no fields", () => {
    expect(buildRenderGroups([])).toEqual([]);
  });

  it("starts a card at a heading and groups the questions after it", () => {
    expect(keysOf(buildRenderGroups([HEADING, SHORT_A, SHORT_B]))).toEqual(["[h:a,b]"]);
  });

  it("starts a new card at each heading", () => {
    const SECOND = { ...HEADING, key: "h2" } as unknown as PublicFormField;
    expect(keysOf(buildRenderGroups([HEADING, SHORT_A, SECOND, SHORT_B]))).toEqual(["[h:a]", "[h2:b]"]);
  });

  it("starts a card for an inline note when none is open (first, or after a page break or a stand-alone paragraph)", () => {
    const SHORT = { key: "a", type: "SHORT_TEXT", info: null } as unknown as PublicFormField;
    expect(buildRenderGroups([INLINE, SHORT])).toEqual([{ kind: "group", heading: null, fields: [INLINE, SHORT] }]);
    const BREAK = { key: "b", type: "PAGE_BREAK", inputType: null } as unknown as PublicFormField;
    expect(buildRenderGroups([BREAK, INLINE, SHORT])).toHaveLength(2);
    expect(buildRenderGroups([PLAIN, INLINE, SHORT])).toEqual([
      { kind: "standalone", field: PLAIN },
      { kind: "group", heading: null, fields: [INLINE, SHORT] },
    ]);
  });

  it("keeps an inline note inside the card", () => {
    expect(keysOf(buildRenderGroups([HEADING, SHORT_A, INLINE, SHORT_B]))).toEqual(["[h:a,note,b]"]);
  });

  it("closes the card at a stand-alone paragraph", () => {
    expect(keysOf(buildRenderGroups([HEADING, SHORT_A, PLAIN, SHORT_B]))).toEqual(["[h:a]", "p", "[-:b]"]);
  });

  it("closes the card at a page break", () => {
    expect(keysOf(buildRenderGroups([HEADING, SHORT_A, BREAK, SHORT_B]))).toEqual(["[h:a]", "pb", "[-:b]"]);
  });

  it("keeps repeat markers inside the card and never closes it", () => {
    expect(keysOf(buildRenderGroups([REPEAT_START, SHORT_A, REPEAT_END]))).toEqual(["[-:start,a,end]"]);
  });

  it("does not split a card for a hidden field", () => {
    expect(keysOf(buildRenderGroups([HEADING, SHORT_A, HIDDEN_X, SHORT_B]))).toEqual(["[h:a,x,b]"]);
  });

  it("keeps a heading with no questions as a card with no rows", () => {
    expect(keysOf(buildRenderGroups([HEADING]))).toEqual(["[h:]"]);
  });

  it("keeps every input field exactly once and in order", () => {
    const fields = [HEADING, SHORT_A, PLAIN, DATE_D, CHOICE_C, BREAK, LONG_D];
    const flat = buildRenderGroups(fields).flatMap((item) =>
      item.kind === "standalone" ? [item.field.key] : [...(item.heading ? [item.heading.key] : []), ...item.fields.map((x) => x.key)],
    );
    expect(flat).toEqual(fields.map((field) => field.key));
  });
});
