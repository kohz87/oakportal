import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { shareholdingTotalMessage } from "@/lib/companies/shareholding-total-message";
import { ssicOrNull } from "@/lib/companies/ssic-or-null";
import { nameMatchKey } from "@/lib/contacts/name-match-key";
import { choiceCountMessage } from "@/server/forms/choice-count-message";
import { matchChoice } from "@/server/forms/match-choice";
import { dateRangeMessage } from "./date-range-message";
import { issueSubject } from "./issue-subject";
import { revealReasonSchema } from "./reveal-reason-schema";

// Regression properties for the "validation gaps" fixes: shareholdings over 100 %, near-duplicate contact names, forms with fewer than
// two choices, reversed date ranges, SSIC codes that are not five digits, a reveal reason of any length, and internal field names in messages.
const hundredths = fc.integer({ min: 0, max: 10000 });

describe("shareholdingTotalMessage", () => {
  it("warns exactly when the total goes past 100 %, counting in hundredths so rounding cannot hide a cent of a percent", () => {
    fc.assert(
      fc.property(hundredths, hundredths, (others, adding) => {
        const message = shareholdingTotalMessage(others / 100, (adding / 100).toFixed(2));
        expect(message === null).toBe(others + adding <= 10000);
        if (message) expect(message).toContain("at most " + Math.max(10000 - others, 0) / 100 + "%");
      }),
      { numRuns: 300 },
    );
  });
});

describe("ssicOrNull", () => {
  it("keeps a code of exactly five digits (spaces around it ignored) and drops everything else", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[0-9]{5}$/), fc.stringMatching(/^[0-9]{1,4}$/), fc.stringMatching(/^[0-9]{6,9}$/), fc.stringMatching(/^[0-9]{4}[A-Za-z]$/), (good, short, long, letters) => {
        expect(ssicOrNull(" " + good + " ")).toBe(good);
        for (const bad of [short, long, letters, "", "   "]) expect(ssicOrNull(bad)).toBeNull();
      }),
      { numRuns: 100 },
    );
    expect(ssicOrNull(null)).toBeNull();
  });
});

describe("nameMatchKey", () => {
  const word = fc.stringMatching(/^[A-Za-z]{3,8}$/);
  it("two spellings of one name share a key: capitals, punctuation, spacing, brackets and Pte Ltd do not matter", () => {
    fc.assert(
      fc.property(word, word, fc.constantFrom("Pte. Ltd.", "PTE LTD", "Private Limited", "pte ltd"), (a, b, ending) => {
        const plain = a + " " + b;
        const key = nameMatchKey(plain);
        expect(key).toBe((a + b).toLowerCase());
        expect(nameMatchKey(a.toUpperCase() + "-" + b + " " + ending + " (ACRA)")).toBe(key);
        expect(nameMatchKey("  " + a + " , " + b.toUpperCase() + "  ")).toBe(key);
      }),
      { numRuns: 100 },
    );
  });
  it("two different names do not share a key", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z]{4,8}$/), fc.stringMatching(/^[a-z]{4,8}$/), (a, b) => {
        fc.pre(a !== b);
        expect(nameMatchKey(a)).not.toBe(nameMatchKey(b));
      }),
      { numRuns: 100 },
    );
  });
});

describe("choiceCountMessage", () => {
  const choice = fc.stringMatching(/^[A-Za-z]{1,6}$/);
  it("a single or multiple choice question needs two different choices; case alone does not make them different", () => {
    fc.assert(
      fc.property(fc.array(choice, { maxLength: 6 }), fc.constantFrom("SINGLE_CHOICE", "MULTIPLE_CHOICE"), (choices, type) => {
        const distinct = new Set(choices.map((c) => c.toLowerCase())).size;
        expect(choiceCountMessage(type, choices) === null).toBe(distinct >= 2);
        expect(choiceCountMessage("SHORT_TEXT", choices)).toBeNull();
      }),
      { numRuns: 200 },
    );
  });
});

describe("matchChoice", () => {
  it("reads a stored answer back as the form's own wording whatever the capitals, spaces or punctuation", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[A-Z][a-z]{2,6}$/), fc.stringMatching(/^[a-z]{2,6}$/), fc.stringMatching(/^[a-z]{3,6}$/), (a, b, other) => {
        const label = a + " " + b;
        const choices = [other + "zz", label];
        expect(matchChoice(label, choices)).toBe(label);
        expect(matchChoice((a + "_" + b).toLowerCase(), choices)).toBe(label);
        expect(matchChoice(a.toUpperCase() + "-" + b.toUpperCase(), choices)).toBe(label);
        expect(matchChoice("nothing" + other + "xx", choices)).toBeNull();
      }),
      { numRuns: 100 },
    );
  });
});

describe("dateRangeMessage", () => {
  const day = fc.integer({ min: 0, max: 20000 }).map((n) => new Date(Date.UTC(1990, 0, 1 + n)).toISOString().slice(0, 10));
  it("refuses a To date before the From date and nothing else", () => {
    fc.assert(
      fc.property(day, day, (from, to) => {
        expect(dateRangeMessage(from, to) !== null).toBe(to < from);
        expect(dateRangeMessage(from, "")).toBeNull();
        expect(dateRangeMessage(null, to)).toBeNull();
      }),
      { numRuns: 200 },
    );
  });
});

describe("revealReasonSchema", () => {
  it("takes a reason of 5 to 200 characters after trimming, and refuses every other length", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 260 }), fc.constantFrom("", " ", "  \t"), (length, pad) => {
        const result = revealReasonSchema.safeParse(pad + "x".repeat(length) + pad);
        expect(result.success).toBe(length >= 5 && length <= 200);
        if (result.success) expect(result.data).toBe("x".repeat(length));
      }),
      { numRuns: 150 },
    );
  });
});

describe("issueSubject", () => {
  it("names a field in plain words: no capitals, no underscores, no trailing Id, and nothing at all for a typed record key", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z]{2,8}$/), fc.stringMatching(/^[A-Z][a-z]{2,8}$/), (first, second) => {
        expect(issueSubject(["x", first + second + "Id"])).toBe(first + " " + second.toLowerCase());
        expect(issueSubject([first + "_" + second.toLowerCase()])).toBe(first + " " + second.toLowerCase());
        expect(issueSubject(["answers", first + " " + second + "!"])).toBe("");
      }),
      { numRuns: 100 },
    );
  });
});
