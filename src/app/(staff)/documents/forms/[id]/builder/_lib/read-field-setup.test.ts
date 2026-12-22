import type { FormField } from "@/generated/prisma/client";
import { describe, expect, it } from "vitest";
import { readFieldSetup } from "./read-field-setup";

// A made-up stored question; only the columns the reader uses matter here.
function storedField(over: Partial<FormField> = {}): FormField {
  return {
    id: "f1",
    workspaceId: "w1",
    formId: "form1",
    optionPresetId: null,
    type: "PARAGRAPH",
    label: "ZZ UX TEST label",
    key: "zz_ux_test",
    placeholder: null,
    subtext: null,
    helpText: null,
    inputType: null,
    options: null,
    validation: null,
    condition: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    layoutWidth: 100,
    position: 0,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    ...over,
  } as FormField;
}

const NONE = new Set<string>();

describe("readFieldSetup", () => {
  it("reads a text block body from subtext and leaves the hint empty", () => {
    const setup = readFieldSetup(storedField({ type: "PARAGRAPH", inputType: "info_text", subtext: "<p>ZZ UX TEST body</p>" }), NONE);
    expect(setup.info.body).toBe("<p>ZZ UX TEST body</p>");
    expect(setup.hint).toBe("");
    expect(setup.info.inputType).toBe("info_text");
  });

  it("reads an image address from placeholder and its caption from subtext", () => {
    const setup = readFieldSetup(storedField({ inputType: "info_image", placeholder: "https://example.test/a.png", subtext: "Caption" }), NONE);
    expect(setup.info.url).toBe("https://example.test/a.png");
    expect(setup.info.caption).toBe("Caption");
    expect(setup.info.body).toBe("");
  });

  it("reads a link's address from placeholder and its text from subtext", () => {
    const setup = readFieldSetup(storedField({ inputType: "info_url", placeholder: "https://example.test/zz", subtext: "ZZ link text" }), NONE);
    expect(setup.info.url).toBe("https://example.test/zz");
    expect(setup.info.caption).toBe("ZZ link text");
    expect(setup.info.body).toBe("");
  });

  it("reads FAQ items from the options list and the FAQ defaults", () => {
    const setup = readFieldSetup(
      storedField({
        inputType: "info_faq",
        options: [{ label: "ZZ UX TEST question", value: "q1", bodyHtml: "<p>ZZ UX TEST answer</p>" }],
        validation: { faqDefaultState: "first_expanded" },
      }),
      NONE,
    );
    expect(setup.info.faq.items).toEqual([{ id: "q1", header: "ZZ UX TEST question", bodyHtml: "<p>ZZ UX TEST answer</p>" }]);
    expect(setup.info.faq.defaultState).toBe("first_expanded");
    expect(setup.info.faq.search).toBe(true);
  });

  it("reads FAQ search as off only when stored false, and a missing key as on", () => {
    expect(readFieldSetup(storedField({ inputType: "info_faq", validation: { faqSearchEnabled: false } }), NONE).info.faq.search).toBe(false);
    expect(readFieldSetup(storedField({ inputType: "info_faq", validation: {} }), NONE).info.faq.search).toBe(true);
  });

  it("reads the tooltip as off when tooltipEnabled is missing, even with help text", () => {
    const setup = readFieldSetup(storedField({ helpText: "ZZ UX TEST help" }), NONE);
    expect(setup.helpTooltip).toEqual({ enabled: false, mode: "hover", text: "ZZ UX TEST help" });
  });

  it("marks a question as on the summary only when its key is in the set", () => {
    expect(readFieldSetup(storedField({ key: "zz_a" }), new Set(["zz_a"])).showOnSummary).toBe(true);
    expect(readFieldSetup(storedField({ key: "zz_b" }), new Set(["zz_a"])).showOnSummary).toBe(false);
  });

  it("reads all defaults for an empty field", () => {
    const setup = readFieldSetup(storedField(), NONE);
    expect(setup).toEqual({
      hint: "",
      placeholder: "",
      helpTooltip: { enabled: false, mode: "hover", text: "" },
      hideLabel: false,
      readOnly: false,
      showOnSummary: false,
      nameCheckRequired: true,
      key: "zz_ux_test",
      type: "PARAGRAPH",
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
        faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: true, items: [] },
      },
    });
  });
});
