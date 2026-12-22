import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Dates are typed and shown as "1 Dec 2026" (or day-first 01/12/2026). A native date box shows the browser's own order
// (mm/dd/yyyy in some locales), so every date field uses DateInput or DateTimeInput. No file is allowed
// to hold the native control: the calendar is our own (DateCalendar), so no file holds one now.
// One exception on purpose: the public form's date box. The house DateInput cannot post its value without script (its visible box
// has no name and its hidden value is fixed at render), and the public form must work with script off, so that one control draws a native
// date input first, and swaps to DateInput (the app's own box and calendar) once script runs. The native box posts YYYY-MM-DD whatever
// the browser shows.
const ALLOWED = new Set<string>(["src/app/(public)/f/[publicId]/_components/PublicFormDateControl.tsx"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("date fields", () => {
  it("never use a native date or date-and-time input", () => {
    const hits = files("src").filter((path) => !ALLOWED.has(path) && /type=(["'](date|datetime-local|time|month|week)["']|\{[^}]*["'](date|datetime-local|time|month|week)["'])/.test(readFileSync(path, "utf8")));
    expect(hits).toEqual([]);
  });
});
