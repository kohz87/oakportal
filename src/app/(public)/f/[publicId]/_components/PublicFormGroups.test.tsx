import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { PublicFormGroups } from "./PublicFormGroups";

const HEADING_1 = {
  key: "h1",
  type: "PARAGRAPH",
  inputType: "info_heading_2",
  label: "h1",
  info: { kind: "heading", level: 2, title: "h1", body: null },
} as unknown as PublicFormField;
const HEADING_2 = { ...HEADING_1, key: "h2", label: "h2", info: { kind: "heading", level: 2, title: "h2", body: null } } as unknown as PublicFormField;
const ONLY_HEADING = { ...HEADING_1, key: "h" } as unknown as PublicFormField;
const A = { key: "a", type: "SHORT_TEXT", label: "a" } as unknown as PublicFormField;
const B = { key: "b", type: "SHORT_TEXT", label: "b" } as unknown as PublicFormField;
const PARA = { key: "p", type: "PARAGRAPH", inputType: "info_text", label: "p" } as unknown as PublicFormField;

const draw = (f: PublicFormField) => <i data-field={f.key}>{f.key}</i>;

describe("PublicFormGroups", () => {
  it("draws the heading above the card of questions after it", () => {
    const html = renderToStaticMarkup(<PublicFormGroups fields={[ONLY_HEADING, A, B]} renderField={draw} />);
    expect(html).toContain('<section class="pub-group">');
    expect(html).toContain('<div class="pub-card">');
    expect(html.indexOf('data-field="h"')).toBeLessThan(html.indexOf('class="pub-card"'));
    expect(html).toContain('data-field="b"');
  });

  it("draws a card with no heading when a group has no heading", () => {
    const html = renderToStaticMarkup(<PublicFormGroups fields={[A]} renderField={draw} />);
    expect(html.match(/pub-card/g)?.length).toBe(1);
  });

  it("renders a heading with no questions and no empty card", () => {
    const html = renderToStaticMarkup(<PublicFormGroups fields={[ONLY_HEADING]} renderField={draw} />);
    expect(html).toContain('data-field="h"');
    expect(html).not.toContain("pub-card");
  });

  it("draws a stand-alone paragraph outside the cards", () => {
    const html = renderToStaticMarkup(<PublicFormGroups fields={[HEADING_1, A, PARA, HEADING_2, B]} renderField={draw} />);
    expect(html.match(/pub-card/g)?.length).toBe(2);
    expect(html).toContain('data-field="p"');
    expect(html.indexOf('data-field="p"')).toBeGreaterThan(html.indexOf("</section>"));
  });
});
