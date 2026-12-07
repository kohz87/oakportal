import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ALL_FIXED_MESSAGE } from "./all-fixed-message";
import { formSummaryLines } from "./form-summary-lines";
import { formSummaryText } from "./form-summary-text";

// Bugs (89f9b79d, 8371e32f): the same error was shown twice (summary plus field), or a message of a field the form does not show
// inline was lost, or "All fixed" was shown as an error.
const message: fc.Arbitrary<string> = fc.constantFrom<string>("Enter a name.", "Enter a date.", "Enter a valid email address.", "Too long: keep it under 51 characters.");
const fieldErrors = fc.dictionary(fc.constantFrom("name", "date", "email", "notes"), fc.array(message, { maxLength: 2 }));
const state = fc.record({
  ok: fc.constant(false),
  error: fc.option(fc.constantFrom("Some fields are invalid", "Enter a name.", "Something went wrong.", ALL_FIXED_MESSAGE, ""), { nil: undefined }),
  fieldErrors,
});
const shownKeys = fc.subarray(["name", "date", "email", "notes"]);

describe("formSummaryLines", () => {
  it("never repeats a line, never shows All fixed, and never repeats a message a shown field already carries", () => {
    fc.assert(
      fc.property(state, shownKeys, (s, shown) => {
        const lines = formSummaryLines(s, shown);
        expect(new Set(lines).size).toBe(lines.length);
        expect(lines).not.toContain(ALL_FIXED_MESSAGE);
        const inline = new Set(Object.entries(s.fieldErrors).filter(([k]) => shown.includes(k)).flatMap(([, m]) => m));
        // A summary that merely repeats an inline message is dropped; messages of fields the form does not render are kept.
        for (const line of lines.slice(s.error && s.error !== ALL_FIXED_MESSAGE && lines[0] === s.error ? 1 : 0)) expect(inline.has(line) && !unshownHas(s, shown, line)).toBe(false);
      }),
      { numRuns: 300 },
    );
  });

  it("keeps every message of a field the form does not render inline", () => {
    fc.assert(
      fc.property(state, shownKeys, (s, shown) => {
        const lines = formSummaryLines(s, shown);
        for (const [key, messages] of Object.entries(s.fieldErrors)) if (!shown.includes(key)) for (const m of messages) expect(lines).toContain(m);
      }),
      { numRuns: 300 },
    );
  });

  it("says nothing for a successful or empty state", () => {
    expect(formSummaryLines({ ok: true, error: "x" }, [])).toEqual([]);
    expect(formSummaryLines(null, [])).toEqual([]);
    expect(formSummaryText(undefined, [])).toBe("");
  });
});

function unshownHas(s: { fieldErrors: Record<string, string[]> }, shown: string[], line: string): boolean {
  return Object.entries(s.fieldErrors).some(([k, m]) => !shown.includes(k) && m.includes(line));
}
