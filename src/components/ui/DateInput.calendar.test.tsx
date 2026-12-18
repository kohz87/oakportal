import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DateCalendar } from "./DateCalendar";
import { DateInput } from "./DateInput";

describe("DateInput calendar", () => {
  it("makes the text box itself the opener, so a click anywhere in it opens the calendar", () => {
    const html = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="2026-12-01" />);
    const box = /<input[^>]*data-date-field="dueDate"[^>]*>/.exec(html)?.[0] ?? "";
    expect(box).toContain('type="text"');
    expect(box).toContain('aria-haspopup="dialog"');
    expect(box).toContain('aria-expanded="false"');
    expect(box).not.toContain("aria-controls");
  });
  it("keeps a calendar icon button that says what it does and is closed", () => {
    const html = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="2026-12-01" />);
    const icon = /<button[^>]*aria-label="Choose a date from a calendar"[^>]*>/.exec(html)?.[0] ?? "";
    expect(icon).toContain('aria-expanded="false"');
  });
  it("has no markup of a native date control", () => {
    const html = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="2026-12-01" />);
    expect(html).not.toContain('type="date"');
    expect(html).not.toContain("date-input-native");
  });
  it("has no calendar when the box is read-only or disabled", () => {
    for (const flag of [{ readOnly: true }, { disabled: true }]) {
      const html = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="2026-12-01" {...flag} />);
      expect(html).not.toContain("aria-haspopup");
      expect(html).not.toContain("<button");
    }
  });
  it("posts the day as an ISO day, day first, and reads a two-digit year on the wire", () => {
    const saved = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="2026-12-01" />);
    expect(saved).toContain('value="1 Dec 2026"');
    expect(saved).toContain('name="dueDate" value="2026-12-01"');
    const typed = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="1/12/26" />);
    expect(typed).toContain('name="dueDate" value="2026-12-01"');
  });
});

describe("DateCalendar", () => {
  const calendar = (props: Partial<Parameters<typeof DateCalendar>[0]> = {}) =>
    renderToStaticMarkup(
      <DateCalendar
        id="c"
        value="2026-12-05"
        today="2026-12-18"
        focusGrid={0}
        onPick={() => undefined}
        {...props}
      />,
    );

  it("shows 42 days of the month with the picked day selected and the one Tab stop on it", () => {
    const html = calendar();
    expect(html.match(/class="cal-day/g)).toHaveLength(42);
    expect(/<button[^>]*data-day="2026-12-05"[^>]*>/.exec(html)?.[0]).toMatch(/aria-pressed="true"[^>]*tabindex="0"|tabindex="0"[^>]*aria-pressed="true"/);
    expect(html.match(/tabindex="0"/g)).toHaveLength(1);
  });
  it("marks today and the days of other months", () => {
    const html = calendar();
    expect(/<button[^>]*data-day="2026-12-18"[^>]*>/.exec(html)?.[0]).toContain("cal-now");
    expect(/<button[^>]*data-day="2026-11-29"[^>]*>/.exec(html)?.[0]).toContain("cal-out");
  });
  it("offers a month select on December, a year select from 1900 to 2100, and a Today button", () => {
    const html = calendar();
    expect(html).toMatch(/<option[^>]*value="12"[^>]*selected/);
    expect(html).toContain('value="1900"');
    expect(html).toContain('value="2100"');
    expect(html).toContain("Today");
  });
  it("disables days and the chevrons outside min and max", () => {
    const low = calendar({ value: "2026-12-12", min: "2026-12-10" });
    expect(/<button[^>]*data-day="2026-12-09"[^>]*>/.exec(low)?.[0]).toContain("disabled");
    expect(/<button[^>]*data-day="2026-12-10"[^>]*>/.exec(low)?.[0]).not.toContain("disabled");
    expect(/<button[^>]*aria-label="Previous month"[^>]*>/.exec(low)?.[0]).toContain("disabled");
    const high = calendar({ max: "2026-12-31" });
    expect(/<button[^>]*aria-label="Next month"[^>]*>/.exec(high)?.[0]).toContain("disabled");
    const late = calendar({ min: "2026-12-19" });
    expect(/<button[^>]*class="cal-today"[^>]*>/.exec(late)?.[0]).toContain("disabled");
  });
  it("starts on today when the box is empty", () => {
    const html = calendar({ value: "" });
    expect(/<button[^>]*data-day="2026-12-18"[^>]*>/.exec(html)?.[0]).toContain('tabindex="0"');
  });
});
