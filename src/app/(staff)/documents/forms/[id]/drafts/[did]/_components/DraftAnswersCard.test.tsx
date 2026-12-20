import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { DraftAnswersCard } from "./DraftAnswersCard";

const PNG = "data:image/png;base64,iVBORw0KGgo=";
const fields = [
  { id: "sign", key: "sign", type: "SIGNATURE", label: "Signed by", inputType: null },
  { id: "name", key: "name", type: "SHORT_TEXT", label: "Name", inputType: null },
] as unknown as FormField[];

describe("DraftAnswersCard", () => {
  it("shows a drawn signature as an image with alt text", () => {
    const html = renderToStaticMarkup(<DraftAnswersCard fields={fields} answers={{ sign: PNG }} />);
    expect(html).toContain("<img");
    expect(html).toContain('alt="Signature of the person who filled in the form: Signed by"');
  });

  it("shows a typed answer as text", () => {
    const html = renderToStaticMarkup(<DraftAnswersCard fields={fields} answers={{ name: "Kopi Lane" }} />);
    expect(html).toContain("Kopi Lane");
  });

  it("shows the empty state when nothing is answered", () => {
    const html = renderToStaticMarkup(<DraftAnswersCard fields={fields} answers={{}} />);
    expect(html).toContain("Nothing has been answered yet.");
  });
});

const repeatRow = (key: string, type = "SHORT_TEXT", inputType: string | null = null, label = key) => ({ id: key, key, type, label, inputType, validation: { repeatItemLabel: "Director" }, options: {}, condition: null });
const repeatFields = [repeatRow("dirs", "PAGE_BREAK", "repeat_start", "Directors"), repeatRow("name", "SHORT_TEXT", null, "Full name"), repeatRow("dirs_end", "PAGE_BREAK", "repeat_end")] as unknown as FormField[];

describe("DraftAnswersCard repeating section", () => {
  it("shows each entry of a repeating section as its own card", () => {
    const html = renderToStaticMarkup(<DraftAnswersCard fields={repeatFields} answers={{ name: ["Ann", "Bo"] }} />);
    expect(html).toContain('aria-label="Director 1"');
    expect(html).toContain('aria-label="Director 2"');
  });

  it("says nothing has been answered when the section holds only blank entries", () => {
    expect(renderToStaticMarkup(<DraftAnswersCard fields={repeatFields} answers={{ name: ["", ""] }} />)).toContain("Nothing has been answered yet.");
  });
});
