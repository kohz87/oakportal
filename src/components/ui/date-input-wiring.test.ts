import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// There is no DOM here, so the places where the date box and its calendar are hooked into the rest of the app are pinned as text:
// take one of these lines out and the matching behaviour is lost.
const read = (name: string) => readFileSync(join(__dirname, name), "utf8");

describe("date box wiring", () => {
  it("opens the calendar on a click anywhere in the text box", () => {
    expect(read("DateInput.tsx")).toMatch(/onClick=\{\(event\) => \{[^}]*if \(editable && !event\.defaultPrevented\) setOpen\(true\)/);
  });
  it("tells the form a calendar pick is an edit, from the hidden field or the wrapper", () => {
    expect(read("DateInput.tsx")).toContain("announceDatePick(hiddenRef.current, wrapRef.current");
  });
  it("lets a popover that holds a date box stay open while the calendar is used", () => {
    expect(readFileSync(join(__dirname, "../shell/useDismiss.ts"), "utf8")).toContain("pressedOutside(ref.current");
    expect(read("CalendarPopover.tsx")).toContain("data-keeps-parent-open");
  });
  it("lets Tab move through the calendar inside a dialog, whose focus trap steps aside", () => {
    expect(read("useFocusTrap.ts")).toContain("if (insideOpenCalendar(document.activeElement)) return;");
  });
  it("closes the calendar when focus leaves it", () => {
    expect(read("CalendarPopover.tsx")).toContain("calendarFocusLeft(document.activeElement");
  });
});
