import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Dates are typed and shown as "1 Dec 2026" (or day-first 01/12/2026). A native date box shows the browser's own order
// (mm/dd/yyyy in some locales), so every date field uses DateInput or DateTimeInput. DateInput.tsx is the only file allowed
// to hold the native control (it uses it only for the calendar button; DateTimeInput builds on DateInput).
const ALLOWED = new Set(["src/components/ui/DateInput.tsx"]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.tsx$/.test(name) && !/\.test\./.test(name) ? [path] : [];
  });
}

describe("date fields", () => {
  it("never use a native date or date-and-time input outside DateInput", () => {
    const hits = files("src").filter((path) => !ALLOWED.has(path) && /type=(["'](date|datetime-local|time|month|week)["']|\{[^}]*["'](date|datetime-local|time|month|week)["'])/.test(readFileSync(path, "utf8")));
    expect(hits).toEqual([]);
  });
});
