import { describe, expect, it } from "vitest";
import type { FormField } from "@/generated/prisma/client";
import { describeRewording } from "./describe-rewording";
import { rewordingNote } from "./rewording-note";

describe("rewordingNote", () => {
  it("counts the answers that keep the old wording, and is honest about older ones that cannot", () => {
    expect(rewordingNote({ kept: 0, older: 0 })).toBeNull();
    expect(rewordingNote({ kept: 1, older: 0 })).toBe("1 answer was given under the old wording. It keeps it.");
    expect(rewordingNote({ kept: 12, older: 0 })).toBe("12 answers were given under the old wording. They keep it.");
    expect(rewordingNote({ kept: 2, older: 3 })).toBe("2 answers were given under the old wording. They keep it. 3 older answers have no wording stored, so they show the new one.");
  });
});

describe("describeRewording", () => {
  const field = { key: "pep", type: "SHORT_TEXT", label: "Are you a PEP?", options: null } as unknown as FormField;

  it("is null for capitals and spaces only, and holds both wordings with ID numbers masked otherwise", () => {
    expect(describeRewording(field, { label: "are you  a pep?", options: null })).toBeNull();
    expect(describeRewording(field, { label: "Is S1234567A a PEP?", options: null })).toMatchObject({ before: { question: "pep", label: "Are you a PEP?" }, after: { question: "pep", label: "Is S••••567A a PEP?" } });
  });
});
