import type { FormFieldType } from "@/generated/prisma/enums";
import { ValidationError } from "@/lib/errors";
import { INFO_TINTS } from "@/lib/forms/info-tints";
import { describe, expect, it } from "vitest";
import { buildFieldSetupData, type FieldSetupSource } from "./build-field-setup-data";

const base = (overrides: Partial<FieldSetupSource> = {}): FieldSetupSource => ({
  key: "zz_field",
  type: "SHORT_TEXT" as FormFieldType,
  inputType: null,
  subtext: null,
  placeholder: null,
  helpText: null,
  hideLabel: false,
  isReadOnly: false,
  options: null,
  validation: null,
  ...overrides,
});
const textBlock = base({ type: "PARAGRAPH" as FormFieldType, inputType: "info_text" });

describe("buildFieldSetupData", () => {
  it("cleans a text block body to the allowed tags and drops script text", () => {
    const out = buildFieldSetupData(textBlock, { info: { body: "<p>a</p><script>x</script><font>t</font>" } });
    expect(out.columns.subtext).toBe("<p>a</p>t");
    expect(out.columns.subtext).not.toContain("script");
  });

  it("strips tags from a hint", () => {
    const out = buildFieldSetupData(base(), { subtext: "<b>Hint</b> text" });
    expect(out.columns.subtext).toBe("Hint text");
  });

  it("refuses an http image address and accepts an https one", () => {
    const image = base({ inputType: "info_image" });
    expect(() => buildFieldSetupData(image, { info: { url: "http://example.test/a.png" } })).toThrow(ValidationError);
    const out = buildFieldSetupData(image, { info: { url: "https://example.test/a.png" } });
    expect(out.columns.placeholder).toBe("https://example.test/a.png");
  });

  it("refuses a javascript link", () => {
    const link = base({ inputType: "info_url" });
    expect(() => buildFieldSetupData(link, { info: { url: "javascript:alert(1)" } })).toThrow(ValidationError);
  });

  it("removes the inline card switch from validation and keeps the stop switch", () => {
    const stored = base({ validation: { infoInlineCard: true, infoStopsProgress: true } });
    const out = buildFieldSetupData(stored, { info: { inlineCard: false } });
    expect(out.columns.validation).toEqual({ infoStopsProgress: true });
  });

  it("keeps each existing FAQ item's value and gives a new item a fresh one", () => {
    const stored = base({
      type: "PARAGRAPH" as FormFieldType,
      inputType: "info_faq",
      options: [{ label: "Old", value: "keep1", bodyHtml: "<p>x</p>" }],
    });
    const out = buildFieldSetupData(stored, {
      info: {
        faqItems: [
          { id: "keep1", header: "Q1", bodyHtml: "<p>a</p>" },
          { id: "client-new", header: "Q2", bodyHtml: "<p>b</p>" },
        ],
      },
    });
    const options = out.columns.options as { label: string; value: string }[];
    expect(options[0]).toMatchObject({ label: "Q1", value: "keep1" });
    expect(options[1]?.label).toBe("Q2");
    expect(options[1]?.value).not.toBe("client-new");
    expect(options[1]?.value.length).toBeGreaterThan(0);
  });

  it("writes the hex from the tint table for a tint", () => {
    const blue = INFO_TINTS.find((tint) => tint.id === "blue")!;
    const out = buildFieldSetupData(textBlock, { info: { tint: "blue" } });
    expect(out.columns.validation).toEqual({ infoBackgroundColor: blue.hex });
  });

  it("returns no columns when nothing changed", () => {
    const out = buildFieldSetupData(base({ key: "zz_field" }), { hideLabel: false, key: "zz_field" });
    expect(out.columns).toEqual({});
    expect(out.newKey).toBeUndefined();
  });

  it("refuses a hint over 500 characters on a short text question", () => {
    expect(() => buildFieldSetupData(base(), { subtext: "a".repeat(501) })).toThrow(ValidationError);
  });

  it("writes the tooltip switch off as false, drops its mode, and leaves the help text column alone", () => {
    const stored = base({ helpText: "Old text", validation: { tooltipEnabled: true, tooltipMode: "hover" } });
    const out = buildFieldSetupData(stored, { tooltipEnabled: false });
    expect(out.columns.validation).toEqual({ tooltipEnabled: false });
    expect(out.columns).not.toHaveProperty("helpText");
  });

  it("writes the tooltip switch explicitly when help text is saved with no switch stored", () => {
    expect(buildFieldSetupData(base(), { helpText: "Use your legal name" }).columns.validation).toEqual({ tooltipEnabled: false });
    expect(buildFieldSetupData(base(), { helpText: "Use your legal name", tooltipEnabled: true }).columns.validation).toEqual({ tooltipEnabled: true });
    // A stored switch is kept as it is, and blank help text writes none.
    expect(buildFieldSetupData(base({ validation: { tooltipEnabled: true } }), { helpText: "New" }).columns).not.toHaveProperty("validation");
    expect(buildFieldSetupData(base(), { helpText: "  " }).columns).not.toHaveProperty("validation");
  });

  it("writes an image caption and a link's text to subtext, never to the help column", () => {
    const image = buildFieldSetupData(base({ inputType: "info_image" }), { info: { caption: "ZZ caption" } });
    expect(image.columns).toEqual({ subtext: "ZZ caption" });
    const link = buildFieldSetupData(base({ inputType: "info_url" }), { info: { caption: "ZZ link text" } });
    expect(link.columns).toEqual({ subtext: "ZZ link text" });
  });

  it("keeps an FAQ item that was not edited exactly as stored, with its other keys", () => {
    const faq = base({
      inputType: "info_faq",
      options: [
        { label: "Q & A one", value: "a", bodyHtml: "<table><tr><td>ZZ</td></tr></table>", extra: 1 },
        { label: "Two", value: "b", bodyHtml: "<p>ZZ two</p>", extra: 2 },
      ],
    });
    const out = buildFieldSetupData(faq, {
      info: {
        faqItems: [
          { id: "a", header: "Q & A one", bodyHtml: "<table><tr><td>ZZ</td></tr></table>" },
          { id: "b", header: "Two changed", bodyHtml: "<p>ZZ two</p>" },
        ],
      },
    });
    expect(out.columns.options).toEqual([
      { label: "Q & A one", value: "a", bodyHtml: "<table><tr><td>ZZ</td></tr></table>", extra: 1 },
      { label: "Two changed", value: "b", bodyHtml: "<p>ZZ two</p>", extra: 2 },
    ]);
  });

  it("writes nothing when no FAQ item changed", () => {
    const options = [{ label: "One", value: "a", bodyHtml: "<h2>ZZ</h2>" }];
    const out = buildFieldSetupData(base({ inputType: "info_faq", options }), { info: { faqItems: [{ id: "a", header: "One", bodyHtml: "<h2>ZZ</h2>" }] } });
    expect(out.columns).toEqual({});
  });
});

describe("buildFieldSetupData, the company name check", () => {
  it("stores advisory or strict and leaves every other rule as it was", () => {
    const stored = base({ type: "COMPANY_NAME_CHECK" as FormFieldType, validation: { layoutBreakBefore: true } });
    expect(buildFieldSetupData(stored, { nameCheckMode: "advisory" }).columns.validation).toEqual({ layoutBreakBefore: true, nameCheckMode: "advisory" });
    expect(buildFieldSetupData(stored, {}).columns).not.toHaveProperty("validation");
  });
});
