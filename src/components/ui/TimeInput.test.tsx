import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { TimeInput } from "./TimeInput";

// Static markup only: the pick and blur behaviour is driven by the browser and is covered by formatTimeText and timeOptions tests.
describe("TimeInput", () => {
  it("is a plain text box with a named clock button, and no native time input", () => {
    const html = renderToStaticMarkup(<TimeInput name="custom.agm_time" value="2:30 pm" onChange={vi.fn()} />);
    expect(html).toContain('type="text"');
    expect(html).toContain('name="custom.agm_time"');
    expect(html).toContain('placeholder="e.g. 2:30 pm"');
    expect(html).toContain('aria-label="Choose a time"');
    expect(html).not.toContain('type="time"');
  });

  it("starts with the list closed", () => {
    const html = renderToStaticMarkup(<TimeInput name="t" value="" onChange={vi.fn()} />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="listbox"');
  });

  it("is a combobox that says whether its list is open and takes a description", () => {
    const html = renderToStaticMarkup(<TimeInput name="t" value="" aria-describedby="why" onChange={vi.fn()} />);
    expect(html).toMatch(/<input[^>]*role="combobox"[^>]*aria-expanded="false"[^>]*aria-describedby="why"/);
  });

  it("marks an unreadable value as invalid", () => {
    const html = renderToStaticMarkup(<TimeInput name="t" value="abc" aria-invalid onChange={vi.fn()} />);
    expect(html).toContain('aria-invalid="true"');
  });
});
