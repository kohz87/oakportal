import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EditableField } from "../_lib/editable-field";
import type { FieldSetup } from "../_lib/field-setup";
import { InfoBlockFields } from "./InfoBlockFields";

const info: FieldSetup["info"] = {
  inputType: "info_text",
  body: "<p>ZZ text block</p>",
  url: "",
  caption: "",
  showInPdf: false,
  inlineCard: false,
  bare: false,
  stopsProgress: false,
  tint: null,
  faq: { defaultState: "collapsed", search: true, mainToggle: false, mainExpanded: false, items: [] },
};

const setup: FieldSetup = {
  hint: "",
  placeholder: "",
  helpTooltip: { enabled: false, mode: "hover", text: "" },
  hideLabel: false,
  readOnly: false,
  showOnSummary: false, nameCheckRequired: true,
  key: "zz_info",
  type: "PARAGRAPH",
  defaultValue: "",
  info,
};

const field: EditableField = {
  id: "f1",
  version: "v1",
  key: "zz_info",
  label: null,
  type: "PARAGRAPH",
  isRequired: false,
  choices: [],
  mapTo: null,
  presetId: null,
  condition: null,
};

const withInfo = (change: Partial<FieldSetup["info"]>) => ({ ...setup, info: { ...info, ...change } });

describe("InfoBlockFields", () => {
  it("shows the rich text editor and the display toggles for a text block", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={setup} update={() => {}} />);
    expect(html).toContain("info-text-editor");
    expect(html).toContain("Show in the PDF");
    expect(html).toContain("Place inside the current card");
    expect(html).toContain("Plain style");
  });

  it("shows the address and caption for an image", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={withInfo({ inputType: "info_image" })} update={() => {}} />);
    expect(html).toContain("Image address");
    expect(html).toContain("Caption");
  });

  it("shows the address and link text for a link", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={withInfo({ inputType: "info_url" })} update={() => {}} />);
    expect(html).toContain("Link address");
    expect(html).toContain("Link text");
  });

  it("sends a heading to the Heading text box and shows its display options, so imported ones can be seen and changed", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={withInfo({ inputType: "info_heading_2" })} update={() => {}} />);
    expect(html).toContain("Heading text box");
    expect(html).toContain("Show in the PDF");
    expect(html).toContain("Plain style");
  });

  it("hides the display toggles for an FAQ and shows its items", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={withInfo({ inputType: "info_faq" })} update={() => {}} />);
    expect(html).toContain("Add item");
    expect(html).not.toContain("Show in the PDF");
    expect(html).not.toContain("Stop the form moving on");
  });

  it("marks the stop-progress toggle with the warning tint", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={setup} update={() => {}} />);
    const toggle = html.match(/<label[^>]*>(?:(?!<\/label>).)*Stop the form moving on/)?.[0] ?? "";
    expect(toggle).toContain("builder-warn-tint");
  });

  it("hides plain style for an image", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={withInfo({ inputType: "info_image" })} update={() => {}} />);
    expect(html).not.toContain("Plain style");
  });

  it("shows the HTML source instead of the editor when the editor cannot show the text", () => {
    const html = renderToStaticMarkup(
      <InfoBlockFields field={field} setup={withInfo({ body: "<table><tr><td>ZZ cell</td></tr></table>" })} update={() => {}} />,
    );
    expect(html).toContain("This text uses formatting the editor cannot show, so it is shown as HTML source.");
    expect(html).toContain("Edit HTML");
    expect(html).not.toContain("info-text-editor");
  });

  it("keeps a paragraph with no information type as its label text until a type is chosen", () => {
    const html = renderToStaticMarkup(<InfoBlockFields field={field} setup={withInfo({ inputType: null })} update={() => {}} />);
    expect(html).toContain("shows its label as text");
    expect(html).not.toContain("Show in the PDF");
  });
});
