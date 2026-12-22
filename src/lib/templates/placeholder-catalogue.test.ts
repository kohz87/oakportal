import { describe, expect, it } from "vitest";
import { buildSnapshotData } from "./build-snapshot-data";
import type { TemplateDataInput } from "./build-template-data-types";
import { formatTokenValue } from "./format-token-value";
import { lookupPath } from "./lookup-path";
import { PLACEHOLDER_CATALOGUE, REPEAT_BLOCKS } from "./placeholder-catalogue";

const FULL: TemplateDataInput = {
  firmName: "Oaktree Advisory",
  firmAddress: "1 Raffles Quay, #20-01, Singapore 048583",
  firmUen: "201234567K",
  today: new Date("2026-11-27T03:00:00.000Z"),
  contact: { name: "Mei Ling Tan", email: "mei.ling@kopilane.example", phone: "+65 6555 0142" },
  company: {
    name: "Kopi Lane Holdings Pte. Ltd.",
    uen: "201812345K",
    entityType: "PRIVATE_LIMITED",
    status: "LIVE",
    incorporationDate: new Date("2018-03-14T00:00:00.000Z"),
    registeredAddress: "8 Holland Hill, #12-03, Singapore 278742",
    homeCurrency: "SGD",
    paidUpCapitalCents: 120000,
    issuedCapitalCents: 120000,
    financialYearEndDay: 31,
    financialYearEndMonth: 12,
    lastAgmDate: new Date("2026-06-30T00:00:00.000Z"),
    details: {
      gstNumber: "ZZ-GST-1",
      gstRegistrationDate: new Date("2020-01-01T00:00:00.000Z"),
      primaryActivity: "62011 | Software",
      secondaryActivity: "70201 | Consultancy",
      auditorName: "ZZ Audit LLP",
      auditorAddress: "1 ZZ Street",
      shareClasses: [{ shareClass: "ORDINARY", shares: BigInt(120000), cents: 120000, currency: "SGD" }],
      directorsFees: [{ yearEnd: "2025-12-31", cents: 2400000, currency: "SGD" }],
      latestYearEnd: "2025-12-31",
      address: { block: "8", street: "Holland Hill", level: "12", unit: "03", building: "ZZ Court", postalCode: "278742", letter: "8 Holland Hill\nSingapore 278742" },
      firstYearEnd: "2018-12-31",
    },
    officers: [
      {
        name: "Mei Ling Tan",
        role: "MANAGING_DIRECTOR",
        identificationPrefix: "S",
        identificationLast4: "312D",
        nationality: "Singaporean",
        address: "1 Harbour Way, Singapore 018989",
        appointmentDate: new Date("2018-03-14T00:00:00.000Z"),
      },
      { name: "ZZ Second Director", role: "DIRECTOR", identificationPrefix: null, identificationLast4: null, nationality: null, address: null, appointmentDate: null },
    ],
    shareholders: [{ name: "Mei Ling Tan", shareClass: "Ordinary", shares: 120000, percentage: 100 }, { name: "ZZ Holder", shareClass: "Ordinary", shares: 1, percentage: null }],
  },
};

describe("placeholder catalogue", () => {
  it("resolves every catalogue key from the one builder", () => {
    const data = buildSnapshotData(FULL);
    const scope = { data, aliases: {} };
    for (const entry of PLACEHOLDER_CATALOGUE) {
      expect(formatTokenValue(lookupPath(scope, entry.key)), entry.key).not.toBeNull();
    }
  });

  it("resolves every repeat-block field for the first item", () => {
    const data = buildSnapshotData(FULL);
    for (const block of REPEAT_BLOCKS) {
      const list = data[block.list] as unknown[];
      const scope = { data, aliases: { [block.alias]: list[0] } };
      for (const field of block.fields) {
        expect(formatTokenValue(lookupPath(scope, field.key)), field.key).not.toBeNull();
      }
    }
  });

  it("prints readable entity type and role text, and a masked ID", () => {
    const data = buildSnapshotData(FULL) as { company: { entityType: string }; officers: Record<string, string>[] };
    expect(data.company.entityType).toBe("Private limited");
    expect(data.officers[0]).toMatchObject({ role: "Managing director", idNumber: "S••••312D" });
  });
});
