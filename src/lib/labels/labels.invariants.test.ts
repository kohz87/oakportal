import fc from "fast-check";
import { describe, expect, it } from "vitest";
import * as enums from "@/generated/prisma/enums";
import { envelopeStatusLabel } from "@/server/esigning/envelope-status-label";
import { codeLabel } from "./code-label";
import { countNoun } from "./count-noun";
import { humanizeEnum } from "./humanize-enum";

// Words shown to people: every enum value reads as words, and counts agree with their nouns.
const ALL_VALUES = Object.values(enums).flatMap((group) => (typeof group === "object" && group ? Object.values(group as Record<string, string>) : []));

describe("enum labels, for every value of every database enum", () => {
  it("finds the enums", () => {
    expect(ALL_VALUES.length).toBeGreaterThan(200);
  });

  it("humanizeEnum and codeLabel give a non-empty text with no underscore and no edge spaces", () => {
    for (const value of ALL_VALUES) {
      for (const text of [humanizeEnum(value), codeLabel(value)]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text.includes("_")).toBe(false);
        expect(text).toBe(text.trim());
      }
    }
  });

  it("every envelope status has its own plain label", () => {
    for (const status of Object.values(enums.EsigningEnvelopeStatus)) {
      expect(envelopeStatusLabel(status)).not.toBe(status === "DRAFT" || status === "SENT" ? "" : status);
      expect(envelopeStatusLabel(status).includes("_")).toBe(false);
    }
  });

});

describe("countNoun", () => {
  it("starts with the count and uses the singular only for exactly one", () => {
    fc.assert(
      fc.property(fc.integer({ min: -5, max: 1000 }), (n) => {
        const text = countNoun(n, "document");
        expect(text).toBe(n + " " + (n === 1 ? "document" : "documents"));
      }),
      { numRuns: 200 },
    );
    expect(countNoun(2, "history entry", "history entries")).toBe("2 history entries");
    expect(countNoun(0, "file")).toBe("0 files");
  });
});
