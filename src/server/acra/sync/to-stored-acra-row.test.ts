import { describe, expect, it } from "vitest";
import { mapAcraCsvRow } from "./map-acra-csv-row";
import { toStoredAcraRow } from "./to-stored-acra-row";

describe("toStoredAcraRow", () => {
  it("stores an empty optional column as null and keeps the required text", () => {
    const mapped = mapAcraCsvRow(
      {
        uen: "2020000001A",
        entity_name: "ZZ UX TEST ONE PTE. LTD.",
        entity_status_description: "Live Company",
        entity_type_description: "Local Company",
        registration_incorporation_date: "",
        account_due_date: "",
        annual_return_date: "na",
      },
      new Set(),
    )!;
    const stored = toStoredAcraRow(mapped, "2026-12-01T00:00:00Z");
    expect(stored).toMatchObject({
      uen: "2020000001A",
      entityName: "ZZ UX TEST ONE PTE. LTD.",
      dataAsOf: "2026-12-01T00:00:00Z",
      block: null,
      postalCode: null,
      address: null,
      annualReturnDate: "na",
      registrationIncorporateDate: null,
    });
  });
});
