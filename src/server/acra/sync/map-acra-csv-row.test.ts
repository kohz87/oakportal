import { describe, expect, it } from "vitest";
import { deriveAcraAddress } from "./derive-acra-address";
import { mapAcraCsvRow } from "./map-acra-csv-row";
import { normalizeCsvDate } from "./normalize-csv-date";

const NO_KEEP = new Set<string>();

function csvRow(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    uen: "201900001Z",
    entity_name: "ZZ UX TEST PTE. LTD.",
    entity_status_description: "Live Company",
    entity_type_description: "Local Company",
    company_type_description: "Exempt Private Company Limited by Shares",
    registration_incorporation_date: "14/03/2019",
    block: "10",
    street_name: "  ZZ UX STREET 1  ",
    level_no: "05",
    unit_no: "01",
    building_name: "ZZ UX BUILDING",
    postal_code: "123456",
    account_due_date: "31/12/2027",
    annual_return_date: "na",
    primary_ssic_code: "62010",
    primary_ssic_description: "Computer programming",
    secondary_ssic_code: "",
    secondary_ssic_description: "",
    no_of_officers: "2",
    former_entity_name1: "",
    uen_of_audit_firm1: "",
    ...overrides,
  };
}

describe("mapAcraCsvRow", () => {
  it("maps a live local company, trimming values and normalising dates", () => {
    const mapped = mapAcraCsvRow(csvRow(), NO_KEEP);
    expect(mapped).toMatchObject({
      uen: "201900001Z",
      entityName: "ZZ UX TEST PTE. LTD.",
      entityType: "Local Company",
      registrationIncorporateDate: "2019-03-14",
      accountDueDate: "2027-12-31",
      annualReturnDate: "na",
      streetName: "ZZ UX STREET 1",
      address: "10 ZZ UX STREET 1 ZZ UX BUILDING #05-01 SINGAPORE 123456",
    });
  });

  it("keeps foreign companies and drops other entity types", () => {
    expect(mapAcraCsvRow(csvRow({ entity_type_description: "Foreign Company" }), NO_KEEP)).not.toBeNull();
    expect(mapAcraCsvRow(csvRow({ entity_type_description: "Limited Liability Partnership" }), NO_KEEP)).toBeNull();
  });

  it.each([
    ["Struck Off", "Struck Off Entity"],
    ["Deregistered", "Deregistered"],
    ["Dissolved", "Dissolved"],
    ["Amalgamated", "Amalgamated"],
    ["empty", ""],
    ["na", "na"],
  ])("drops a dead status (%s)", (_label, status) => {
    expect(mapAcraCsvRow(csvRow({ entity_status_description: status }), NO_KEEP)).toBeNull();
  });

  it("keeps a dead company whose UEN belongs to a company in the workspace", () => {
    const keep = new Set(["201900001Z"]);
    const mapped = mapAcraCsvRow(csvRow({ entity_status_description: "Struck Off Entity" }), keep);
    expect(mapped?.entityStatus).toBe("Struck Off Entity");
  });

  it("keeps a row of another entity type when its UEN is in the workspace, matching case-insensitively", () => {
    const keep = new Set(["201900001Z"]);
    const row = csvRow({ uen: " 201900001z ", entity_type_description: "Sole Proprietorship" });
    expect(mapAcraCsvRow(row, keep)?.uen).toBe("201900001z");
  });

  it("drops a row with no UEN or no name", () => {
    expect(mapAcraCsvRow(csvRow({ uen: " " }), NO_KEEP)).toBeNull();
    expect(mapAcraCsvRow(csvRow({ entity_name: "" }), NO_KEEP)).toBeNull();
  });

  it("fails loudly when the registration date column is missing, even for a row that would be filtered", () => {
    const row = csvRow({ entity_status_description: "Dissolved" });
    delete (row as Partial<Record<string, string>>).registration_incorporation_date;
    expect(() => mapAcraCsvRow(row, NO_KEEP)).toThrow("missing required registration_incorporation_date column");
  });

  it.each([
    "uen",
    "entity_name",
    "entity_status_description",
    "entity_type_description",
    "registration_incorporation_date",
    "account_due_date",
    "annual_return_date",
  ])("fails loudly when the %s column is missing, so a renamed column cannot filter every row out", (column) => {
    const row = csvRow();
    delete (row as Partial<Record<string, string>>)[column];
    expect(() => mapAcraCsvRow(row, NO_KEEP)).toThrow("missing required " + column + " column");
  });

  it("cuts a long value to its column limit", () => {
    const mapped = mapAcraCsvRow(csvRow({ entity_name: "N".repeat(900) }), NO_KEEP);
    expect(mapped?.entityName).toHaveLength(500);
  });
});

describe("normalizeCsvDate", () => {
  it("turns DD/MM/YYYY into YYYY-MM-DD and leaves other text alone", () => {
    expect(normalizeCsvDate("01/02/2026")).toBe("2026-02-01");
    expect(normalizeCsvDate(" na ")).toBe("na");
    expect(normalizeCsvDate("2026-02-01")).toBe("2026-02-01");
  });
});

describe("deriveAcraAddress", () => {
  const empty = { block: "", streetName: "", buildingName: "", levelNo: "", unitNo: "", postalCode: "" };

  it("is empty when there is no address part", () => {
    expect(deriveAcraAddress({ ...empty, postalCode: "123456" })).toBe("");
  });

  it("skips empty parts and keeps the level and unit together", () => {
    expect(deriveAcraAddress({ ...empty, streetName: "ZZ UX ROAD", levelNo: "03", postalCode: "654321" })).toBe(
      "ZZ UX ROAD #03 SINGAPORE 654321",
    );
  });
});
