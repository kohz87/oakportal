import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { ACTIVATED_DAY, EFFECTIVE_DATE_KEY, ON_SIGNING, SIGNING_WORDS } from "@/lib/templates/agreement/is-signing-words";
import type { LiveDocument } from "./live-document";
import type { LiveField } from "./live-state-schema";
import { withEffectiveDate } from "./with-effective-date";

const DAYS = ["5 Jan 2027", "10 Dec 2026", "25 Nov 2026"];
const day = fc.constantFrom("", ...DAYS);
const words = fc.constantFrom(SIGNING_WORDS, " The Date Of Signing ");
const live = (field: Pick<LiveField, "value" | "source" | "sourceNote">) => ({ doc: { type: "doc" }, state: { fields: { [EFFECTIVE_DATE_KEY]: { type: "date", label: "Effective date", options: [], idKey: null, at: "2026-12-27T00:00:00.000Z", byId: null, ...field } } } }) as unknown as LiveDocument;
const fieldOf = (one: LiveDocument) => one.state.fields[EFFECTIVE_DATE_KEY]!;

describe("withEffectiveDate", () => {
  it("prints only what a person typed or the agreement says now, whatever the document had, and says from where; read twice it is the same object", () => {
    fc.assert(
      fc.property(fc.constantFrom("agreement", "batch", "person") as fc.Arbitrary<LiveField["source"]>, fc.oneof(day, words), fc.oneof(day, words), day, day, (source, value, typed, agreed, activated) => {
        const after = withEffectiveDate(live({ value, source, sourceNote: null }), { typed, agreed, activated });
        const now = fieldOf(after);
        const isWords = (text: string) => text.trim().toLowerCase() === SIGNING_WORDS;
        const isMine = source === "person" && (value === "" ? !agreed && !activated : !(isWords(value) && agreed));
        const isTyped = typed !== "" && !(isWords(typed) && agreed);
        expect(now.value.trim().toLowerCase()).toBe((isMine ? value : isTyped ? typed : agreed || activated).trim().toLowerCase());
        expect(now.source).toBe(isMine ? "person" : isTyped ? "batch" : "agreement");
        if (now.source === "agreement") expect(now.sourceNote).toBe(agreed ? null : activated ? ACTIVATED_DAY : ON_SIGNING);
        expect(withEffectiveDate(after, { typed, agreed, activated })).toBe(after);
      }),
      { numRuns: 1000 },
    );
  });
  it("leaves a document for no agreement, and one that does not ask, alone", () => {
    const one = live({ value: "25 Nov 2026", source: "agreement", sourceNote: null });
    expect(withEffectiveDate(one, undefined)).toBe(one);
    const other = { doc: { type: "doc" }, state: { fields: {} } } as unknown as LiveDocument;
    expect(withEffectiveDate(other, { typed: "", agreed: "", activated: "" })).toBe(other);
  });
});
