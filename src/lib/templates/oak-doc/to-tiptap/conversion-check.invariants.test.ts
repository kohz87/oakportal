import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { conversionCheck, type CheckedVersion } from "./conversion-check";

const EDITS = ["saved", "field_types", "resolutions", "switched_on", "conversion_checked", "restored"] as const;
const history = fc.array(fc.record({ reason: fc.constantFrom(...EDITS), back: fc.nat(30) }), { maxLength: 12 }).map((edits) =>
  edits.reduce<CheckedVersion[]>((rows, { reason, back }) => [...rows, { version: rows.length + 1, reason, restoredFrom: reason === "restored" ? 1 + (back % rows.length) : null }], [{ version: 1, reason: "converted", restoredFrom: null }]),
);

describe("what somebody has done with a template an older converter made", () => {
  it("is again what it was when an earlier version is put back, and stays closed after any other change", () => {
    fc.assert(
      fc.property(history, fc.nat(30), (rows, pick) => {
        const now = conversionCheck(rows);
        const back = 1 + (pick % rows.length);
        const next = (reason: string, restoredFrom: number | null = null) => conversionCheck([...rows, { version: rows.length + 1, reason, restoredFrom }]);
        expect(next("restored", back)).toBe(conversionCheck(rows.slice(0, back)));
        expect(next("conversion_checked")).toBe("closed");
        expect(next("saved")).toBe(now === "closed" ? "closed" : "edited");
        for (const reason of ["field_types", "resolutions", "switched_on"]) expect(next(reason)).toBe(now);
      }),
    );
  });
});
