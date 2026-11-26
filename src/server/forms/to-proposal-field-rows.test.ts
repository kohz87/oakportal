import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { toProposalFieldRows } from "./to-proposal-field-rows";

describe("toProposalFieldRows", () => {
  it("pairs each mapped answer with the current value, using null when nothing is on file", () => {
    const rows = toProposalFieldRows(
      [{ target: "company.name", label: "Company name", incoming: "Kopi Lane Holdings Pte. Ltd." }],
      {},
    );
    expect(rows).toEqual([
      { fieldKey: "company.name", label: "Company name", currentValue: null, incomingValue: "Kopi Lane Holdings Pte. Ltd." },
    ]);
  });

  it("refuses two answers mapped to the same record field", () => {
    expect(() =>
      toProposalFieldRows(
        [
          { target: "company.name", label: "Company", incoming: "A" },
          { target: "company.name", label: "Trading name", incoming: "B" },
        ],
        {},
      ),
    ).toThrow(ValidationError);
  });
});
