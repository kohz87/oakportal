import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DateTimeInput } from "./DateTimeInput";

describe("DateTimeInput starting value", () => {
  it("starts on the given date and time and posts them unchanged", () => {
    const html = renderToStaticMarkup(<DateTimeInput name="sentAt" defaultValue="2026-12-01T14:05" />);
    expect(html).toContain('value="2026-12-01T14:05"');
    expect(html).toContain('value="14:05"');
  });
  it("keeps the saved time as the posted time on an edit form", () => {
    const html = renderToStaticMarkup(<DateTimeInput name="sentAt" defaultValue="2026-12-01T14:05" keepSavedTime />);
    expect(html).toContain('value="2026-12-01T14:05"');
  });
  it("starts empty and posts nothing without a starting value", () => {
    const html = renderToStaticMarkup(<DateTimeInput name="sentAt" />);
    expect(html).toContain('name="sentAt" value=""');
  });
});
