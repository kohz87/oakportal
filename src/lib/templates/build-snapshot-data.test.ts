import { describe, expect, it } from "vitest";
import { buildSnapshotData } from "./build-snapshot-data";
import type { TemplateDataInput } from "./build-template-data-types";

const input: TemplateDataInput = {
  firmName: "Oaktree Advisory",
  firmAddress: "1 Raffles Quay, #20-01, Singapore 048583",
  firmUen: "201234567K",
  today: new Date("2026-11-27T03:00:00.000Z"),
  contact: { name: "Mei Ling Tan", email: null, phone: "+65 6555 0142" },
  company: {
    name: "Kopi Lane Holdings Pte. Ltd.",
    uen: "201812345K",
    entityType: "Private limited",
    status: "Live",
    incorporationDate: new Date("2018-03-14T00:00:00.000Z"),
    registeredAddress: "8 Holland Hill, #12-03, Singapore 278742",
    homeCurrency: "SGD",
    paidUpCapitalCents: 120000,
    issuedCapitalCents: null,
    financialYearEndDay: 31,
    financialYearEndMonth: 12,
    lastAgmDate: null,
    officers: [
      {
        name: "Tan Mei Ling",
        role: "MANAGING_DIRECTOR",
        identificationPrefix: "S",
        identificationLast4: "312D",
        nationality: "Singaporean",
        address: null,
        appointmentDate: new Date("2018-03-14T00:00:00.000Z"),
      },
    ],
    shareholders: [{ name: "Tan Mei Ling", shareClass: "Ordinary", shares: 120000, percentage: 100 }],
  },
};

describe("buildSnapshotData", () => {
  it("formats money, dates and the financial year end for the catalogue keys", () => {
    const data = buildSnapshotData(input) as Record<string, Record<string, unknown>>;
    expect(data.company?.paidUpCapital).toBe("S$1,200.00");
    expect(data.company?.issuedCapital).toBeNull();
    expect(data.company?.incorporationDate).toBe("14 Mar 2018");
    expect(data.company?.financialYearEnd).toBe("31 Dec");
    expect(data.today).toBe("27 Nov 2026");
    expect(data.firm).toEqual({ name: "Oaktree Advisory", address: "1 Raffles Quay, #20-01, Singapore 048583", uen: "201234567K" });
  });

  it("masks ID numbers and formats officer roles and shareholder shares", () => {
    const data = buildSnapshotData(input) as { officers: Record<string, unknown>[]; shareholders: Record<string, unknown>[] };
    expect(data.officers[0]).toMatchObject({ name: "Tan Mei Ling", role: "Managing director", idNumber: "S••••312D" });
    expect(data.shareholders[0]).toMatchObject({ shares: "120,000", percentage: "100.00%" });
  });

  it("gives null for an unknown contact e-mail", () => {
    const data = buildSnapshotData(input) as { contact: Record<string, unknown> };
    expect(data.contact).toEqual({ name: "Mei Ling Tan", email: null, phone: "+65 6555 0142" });
  });
});
