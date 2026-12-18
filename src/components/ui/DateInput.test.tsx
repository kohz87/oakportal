import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DateInput } from "./DateInput";
import { dateInputText } from "./date-input-text";
import { DateTimeInput } from "./DateTimeInput";
import { dateInputLeave } from "./date-input-leave";
import { dateInputMessage } from "./date-input-message";
import { dateInputSync } from "./date-input-sync";
import { dateInputTyping } from "./date-input-typing";
import { dateInputWire } from "./date-input-wire";

describe("DateInput", () => {
  it("shows a saved day as 1 Dec 2026 and posts it as an ISO day", () => {
    const html = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="2026-12-01" />);
    expect(html).toContain('value="1 Dec 2026"');
    expect(html).toContain('type="hidden" name="dueDate" value="2026-12-01"');
    expect(html).toContain('type="text"');
  });
  it("posts nothing for an empty box and keeps required on the visible box", () => {
    const html = renderToStaticMarkup(<DateInput name="dueDate" required />);
    expect(html).toContain('name="dueDate" value=""');
    expect(html).toMatch(/<input[^>]*required[^>]*type="text"|<input[^>]*type="text"[^>]*required/);
  });
  it("sends unreadable text as typed so the server can refuse it", () => {
    const html = renderToStaticMarkup(<DateInput name="dueDate" defaultValue="not a date" />);
    expect(html).toContain('name="dueDate" value="not a date"');
  });
  it("has no calendar button when it cannot be edited", () => {
    const html = renderToStaticMarkup(<DateInput readOnly defaultValue="2026-12-01" />);
    expect(html).not.toContain("calendar");
    expect(html).not.toContain("aria-haspopup");
  });
});

describe("DateTimeInput", () => {
  it("renders a date box, a 24-hour time box and one hidden field", () => {
    const html = renderToStaticMarkup(<DateTimeInput name="sentAt" />);
    expect(html).toContain('name="sentAt"');
    expect(html).toContain("e.g. 14:05");
  });
});

describe("dateInputMessage", () => {
  it("says what is wrong, in plain words", () => {
    expect(dateInputMessage("")).toBeNull();
    expect(dateInputMessage("1 Dec 2026")).toBeNull();
    expect(dateInputMessage("banana")).toBe("Enter a real date, like 15 Mar 2027.");
    expect(dateInputMessage("1 Dec 2026", "2026-12-02")).toBe("Choose 2 Dec 2026 or later.");
    expect(dateInputMessage("5 Dec 2026", undefined, "2026-12-04")).toBe("Choose 4 Dec 2026 or earlier.");
  });
});

// The browser behaviour is these small rules (no jsdom here): what is posted, what a parent hears while typing, on leaving, on a
// calendar pick and on a new controlled value.
describe("date box behaviour", () => {
  it("posts empty, an ISO day, or the text as typed", () => {
    expect(dateInputWire("  ")).toBe("");
    expect(dateInputWire("01/12/2026")).toBe("2026-12-01");
    expect(dateInputWire("banana")).toBe("banana");
  });
  it("tells a parent only about a day, or an emptied box, while typing", () => {
    expect(dateInputTyping("1 Dec 20")).toBeNull();
    expect(dateInputTyping("1/12/2026")).toBe("2026-12-01");
    expect(dateInputTyping("")).toBe("");
  });
  it("writes a date in the app format on leaving, and never clears text that is not a date", () => {
    expect(dateInputLeave("01/12/2026")).toEqual({ text: "1 Dec 2026", notify: null });
    expect(dateInputLeave("banana")).toEqual({ text: "banana", notify: "banana" });
    expect(dateInputLeave("")).toEqual({ text: "", notify: null });
  });
  it("reads a short year on leaving and tells the parent the day", () => {
    expect(dateInputLeave("1/12/26")).toEqual({ text: "1 Dec 2026", notify: "2026-12-01" });
    expect(dateInputLeave("28sep25")).toEqual({ text: "28 Sep 2025", notify: "2025-09-28" });
  });
  it("posts a short-year date as an ISO day, and keeps typing and messages on the rules they had", () => {
    expect(dateInputWire("1/12/26")).toBe("2026-12-01");
    expect(dateInputMessage("1/12/26")).toBeNull();
    expect(dateInputTyping("1/12/26")).toBeNull();
    expect(dateInputSync("2026-12-01", "1/12/26")).toBeNull();
  });
  it("shows a calendar pick in the app format", () => {
    expect(dateInputText("2026-12-05")).toBe("5 Dec 2026");
  });
  it("follows a new controlled value without overwriting what is typed", () => {
    expect(dateInputSync("2026-12-01", "1 Dec 2026")).toBeNull();
    expect(dateInputSync("2026-12-05", "1 Dec 2026")).toBe("5 Dec 2026");
    expect(dateInputSync("", "5 Dec 2026")).toBe("");
    expect(dateInputSync("banana", "banana")).toBeNull();
  });
  it("goes back to the default value text on form reset", () => {
    expect(dateInputText("2026-12-01")).toBe("1 Dec 2026");
    expect(dateInputText("")).toBe("");
  });
});
