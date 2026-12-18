import { describe, expect, it } from "vitest";
import { calendarKeyAction } from "./calendar-key-action";

describe("calendarKeyAction", () => {
  it("opens the calendar with ArrowDown, and focuses the grid when it is already open", () => {
    expect(calendarKeyAction("ArrowDown", false, false)).toBe("open-and-focus");
    expect(calendarKeyAction("ArrowDown", true, false)).toBe("open-and-focus");
    expect(calendarKeyAction("ArrowDown", false, true)).toBe("focus-grid");
  });
  it("closes with Alt+ArrowUp only while open", () => {
    expect(calendarKeyAction("ArrowUp", true, true)).toBe("close");
    expect(calendarKeyAction("ArrowUp", false, true)).toBeNull();
  });
  it("commits the typed date on Enter, open or closed (so a short year is written in full before the form is sent)", () => {
    expect(calendarKeyAction("Enter", false, true)).toBe("commit");
    expect(calendarKeyAction("Enter", false, false)).toBe("commit");
  });
  it("leaves every other key to the box", () => {
    expect(calendarKeyAction("Escape", false, true)).toBeNull();
    expect(calendarKeyAction("ArrowLeft", false, true)).toBeNull();
    expect(calendarKeyAction("1", false, false)).toBeNull();
  });
});
