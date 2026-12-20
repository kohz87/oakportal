import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { RepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { RepeatEntryCards } from "./RepeatEntryCards";

const data = {
  section: {} as RepeatEntries["section"],
  title: "Directors",
  entries: [
    { number: 1, title: "Director 1", rows: [{ key: "name", label: "Name", value: "Ann" }] },
    { number: 2, title: "Director 2", rows: [{ key: "name", label: "Name", value: "Bo" }] },
  ],
} as RepeatEntries;

describe("RepeatEntryCards", () => {
  it("makes one card per entry titled with the item label", () => {
    const html = renderToStaticMarkup(<RepeatEntryCards data={data} />);
    expect(html).toContain('aria-label="Director 1"');
    expect(html).toContain('aria-label="Director 2"');
  });

  it("shows each entry's labels and values in its own card", () => {
    const html = renderToStaticMarkup(<RepeatEntryCards data={data} />);
    expect(html).toContain("Ann");
    expect(html).toContain("Bo");
  });

  it("renders nothing without entries", () => {
    expect(renderToStaticMarkup(<RepeatEntryCards data={{ ...data, entries: [] }} />)).toBe("");
  });

  it("does not join entries with a semicolon", () => {
    expect(renderToStaticMarkup(<RepeatEntryCards data={data} />)).not.toContain(";");
  });

  it("shows a drawn signature as a picture, not as text", () => {
    const signed = { ...data, entries: [{ number: 1, title: "Director 1", rows: [{ key: "sig", label: "Signature", value: "Signed", signatureSrc: "data:image/png;base64,iVBORw0KGgo=" }] }] } as RepeatEntries;
    const html = renderToStaticMarkup(<RepeatEntryCards data={signed} />);
    expect(html).toContain('<img src="data:image/png;base64,iVBORw0KGgo="');
    expect(html).not.toContain(">Signed<");
  });
});
