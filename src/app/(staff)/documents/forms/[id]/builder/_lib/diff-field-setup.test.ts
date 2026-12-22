import { describe, expect, it } from "vitest";
import type { FieldSetup } from "./field-setup";
import { diffFieldSetup } from "./diff-field-setup";

// A made-up question's settings; each test changes one part of a copy.
function setupOf(over: Partial<FieldSetup> = {}): FieldSetup {
  return {
    hint: "ZZ UX TEST hint",
    placeholder: "",
    helpTooltip: { enabled: false, mode: "hover", text: "" },
    hideLabel: false,
    nameCheckRequired: true,
    readOnly: false,
    showOnSummary: false,
    key: "zz_ux_test",
    type: "SHORT_TEXT",
    defaultValue: "",
    info: {
      inputType: null,
      body: "",
      url: "",
      caption: "",
      showInPdf: false,
      inlineCard: false,
      bare: false,
      stopsProgress: false,
      tint: null,
      faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: false, items: [] },
    },
    ...over,
  };
}

describe("diffFieldSetup", () => {
  it("returns null when the two settings are equal", () => {
    expect(diffFieldSetup(setupOf(), setupOf())).toBeNull();
  });

  it("sends only the hint, as subtext, when only the hint changed", () => {
    expect(diffFieldSetup(setupOf(), setupOf({ hint: "ZZ UX TEST new hint" }))).toEqual({ subtext: "ZZ UX TEST new hint" });
  });

  it("sends the whole FAQ list when one FAQ header is edited", () => {
    const items = [{ id: "q1", header: "ZZ UX TEST old", bodyHtml: "<p>ZZ UX TEST answer</p>" }];
    const original = setupOf({ info: { ...setupOf().info, inputType: "info_faq", faq: { ...setupOf().info.faq, items } } });
    const next = setupOf({ info: { ...original.info, faq: { ...original.info.faq, items: [{ ...items[0], header: "ZZ UX TEST new" }] } } });
    expect(diffFieldSetup(original, next)).toEqual({ info: { faqItems: [{ id: "q1", header: "ZZ UX TEST new", bodyHtml: "<p>ZZ UX TEST answer</p>" }] } });
  });

  it("sends only the FAQ setting that changed, under info.faq", () => {
    const original = setupOf({ info: { ...setupOf().info, inputType: "info_faq" } });
    const next = setupOf({ info: { ...original.info, faq: { ...original.info.faq, defaultState: "first_expanded" } } });
    expect(diffFieldSetup(original, next)).toEqual({ info: { faq: { defaultState: "first_expanded" } } });
  });

  it("sends the tooltip switch along with changed help text, even when the switch was not touched", () => {
    const next = setupOf({ helpTooltip: { enabled: false, mode: "hover", text: "ZZ help" } });
    expect(diffFieldSetup(setupOf(), next)).toEqual({ helpText: "ZZ help", tooltipEnabled: false });
  });

  it("sends tooltipEnabled when the tooltip is toggled", () => {
    const next = setupOf({ helpTooltip: { enabled: true, mode: "hover", text: "" } });
    expect(diffFieldSetup(setupOf(), next)).toEqual({ tooltipEnabled: true });
  });

  it("sends key when the key is renamed, and type when the type changes", () => {
    expect(diffFieldSetup(setupOf(), setupOf({ key: "zz_ux_renamed" }))).toEqual({ key: "zz_ux_renamed" });
    expect(diffFieldSetup(setupOf(), setupOf({ type: "PARAGRAPH" }))).toEqual({ type: "PARAGRAPH" });
  });

  it("sends a cleared default value as null", () => {
    const original = setupOf({ defaultValue: "ZZ UX TEST" });
    expect(diffFieldSetup(original, setupOf({ defaultValue: "" }))).toEqual({ defaultValue: null });
  });

  it("writes a changed text block body under info, not the hint", () => {
    const original = setupOf({ hint: "", info: { ...setupOf().info, inputType: "info_text", body: "<p>a</p>" } });
    const next = setupOf({ hint: "", info: { ...original.info, body: "<p>b</p>" } });
    expect(diffFieldSetup(original, next)).toEqual({ info: { body: "<p>b</p>" } });
  });

  it("writes a changed image address under info", () => {
    const original = setupOf({ hint: "", info: { ...setupOf().info, inputType: "info_image", url: "https://example.test/a.png" } });
    const next = setupOf({ hint: "", info: { ...original.info, url: "https://example.test/b.png" } });
    expect(diffFieldSetup(original, next)).toEqual({ info: { url: "https://example.test/b.png" } });
  });
});

describe("diffFieldSetup, the company name check", () => {
  it("sends strict or advisory only when the switch moved", () => {
    const on = setupOf();
    const off = setupOf({ nameCheckRequired: false });
    expect(diffFieldSetup(on, off)).toEqual({ nameCheckMode: "advisory" });
    expect(diffFieldSetup(off, on)).toEqual({ nameCheckMode: "strict" });
    expect(diffFieldSetup(off, off)).toBeNull();
  });
});
