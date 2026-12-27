import { describe, expect, it } from "vitest";
import type { CompanySnapshot } from "@/lib/templates/build-template-data-types";
import { buildOakDocDates } from "./build-oak-doc-dates";
import { buildOakDocItems } from "./build-oak-doc-items";
import { buildOakDocValues } from "./build-oak-doc-values";
import { describeUnsupportedOakDocTags } from "./describe-unsupported-oak-doc-tags";
import { readOakDocAskedTags } from "./read-oak-doc-asked-tags";
import { readOakDocMetadata } from "./read-oak-doc-metadata";

const company: CompanySnapshot = {
  name: "Kopi Lane Holdings Pte Ltd",
  uen: "202600001K",
  entityType: "PRIVATE_LIMITED",
  status: "LIVE",
  incorporationDate: new Date("2026-03-02T00:00:00Z"),
  registeredAddress: "1 Example Road",
  homeCurrency: "SGD",
  paidUpCapitalCents: 1000000,
  issuedCapitalCents: 1000000,
  financialYearEndDay: 31,
  financialYearEndMonth: 12,
  lastAgmDate: null,
  officers: [
    { name: "Alex Tan", role: "MANAGING_DIRECTOR", identificationPrefix: "S", identificationLast4: "567A", nationality: "Singaporean", address: "2 Example Road", appointmentDate: new Date("2026-03-02T00:00:00Z") },
    { name: "Mary Lee", role: "SECRETARY", identificationPrefix: null, identificationLast4: null, nationality: null, address: null, appointmentDate: null },
  ],
  shareholders: [{ name: "Alex Tan", shareClass: "Ordinary", shares: 50000, percentage: 100 }],
};

describe("buildOakDocValues", () => {
  const data = { company: { name: "Kopi Lane Holdings Pte Ltd", uen: "202600001K", incorporationDate: "2 Mar 2026", lastAgmDate: null }, contact: { name: "Jo Lim", email: null }, today: "1 Dec 2026" };
  const values = buildOakDocValues({ data, master: { "custom.venue": "Boardroom" }, askedTags: ["custom.venue", "custom.time"], generatedBy: "Sam Ong", directorCount: 2, shareholderCount: 1 });

  it("maps Oakcloud tags onto the data Oakportal already collects", () => {
    expect(values["company.name"]).toBe("Kopi Lane Holdings Pte Ltd");
    expect(values["company.incorporationDate"]).toBe("2 Mar 2026");
    expect(values["selectedContact.name"]).toBe("Jo Lim");
    expect(values["system.currentDate"]).toBe("1 Dec 2026");
    expect(values["system.generatedBy"]).toBe("Sam Ong");
  });
  it("sets every known company detail, blank when there is none, and leaves out tags with no source", () => {
    expect(values["selectedContact.email"]).toBe("");
    expect(values["company.lastAgmDate"]).toBeUndefined();
    expect(values["company.financialYearEnd"]).toBe("");
    expect(values).not.toHaveProperty("company.address.block");
    expect(values).not.toHaveProperty("selectedDirector.name");
  });
  it("takes custom fields from the batch, blank until answered", () => {
    expect(values["custom.venue"]).toBe("Boardroom");
    expect(values["custom.time"]).toBe("");
  });
  it("takes an agreement's dates from the batch, and no effective date when the agreement gives none", () => {
    const base = { data, askedTags: [], generatedBy: null, directorCount: 0, shareholderCount: 0 };
    const agreement = buildOakDocValues({ ...base, master: { "agreement.date": "1 Dec 2026", "agreement.effectiveDate": "", "agreement.termMonths": "24" } });
    expect(agreement).toMatchObject({ "agreement.agreementDate": "1 Dec 2026", "agreement.effectiveDate": "", "agreement.termMonths": "24", "agreement.term": "2 years" });
    // GH15: the agreement's own date was put in silently.
    expect(buildOakDocDates({ incorporationDate: null, today: new Date("2026-12-01T03:00:00Z"), master: { "agreement.date": "1 Dec 2026", "agreement.effectiveDate": "" } })).not.toHaveProperty(["agreement.effectiveDate"]);
    expect(buildOakDocDates({ incorporationDate: null, today: new Date("2026-12-01T03:00:00Z"), master: { "agreement.date": "1 Dec 2026", "agreement.effectiveDate": "the date of signing" } })).not.toHaveProperty(["agreement.effectiveDate"]);
    expect(buildOakDocValues({ ...base, master: { "agreement.date": "1 Dec 2026", "agreement.termMonths": "18" } })["agreement.term"]).toBe("18 months");
    expect(buildOakDocValues({ ...base, master: {} })).not.toHaveProperty("agreement.agreementDate");
    expect(buildOakDocDates({ incorporationDate: null, today: new Date("2026-12-01T03:00:00Z"), master: { "agreement.date": "1 Dec 2026", "agreement.effectiveDate": "5 Jan 2027" } })).toMatchObject({
      "agreement.agreementDate": "2026-12-01",
      "agreement.effectiveDate": "2027-01-05",
    });
  });
  it("says whether more than one director or shareholder is listed", () => {
    expect(values["directors.isPlural"]).toBe("Yes");
    expect(values["shareholders.isPlural"]).toBe("");
  });
});

describe("buildOakDocItems and dates", () => {
  const items = buildOakDocItems(company);
  it("lists directors only, with masked ID numbers", () => {
    expect(items["repeat.directors"]).toHaveLength(1);
    expect(items["repeat.directors"]?.[0]?.values["director.name"]).toBe("Alex Tan");
    expect(items["repeat.directors"]?.[0]?.values["director.role"]).toBe("Managing director");
    expect(items["repeat.directors"]?.[0]?.values["director.identificationNumber"]).toBe("S••••567A");
    expect(items["repeat.directors"]?.[0]?.dates["director.appointmentDate"]).toBe("2026-03-02");
  });
  it("lists shareholders with the fields Oakportal holds", () => {
    expect(items["repeat.shareholders"]?.[0]?.values).toEqual({
      "shareholder.name": "Alex Tan",
      "shareholder.shareClass": "Ordinary",
      "shareholder.numberOfShares": "50,000",
      "shareholder.percentageHeld": "100.00%",
      "shareholder.isCorporate": "",
    });
  });
  it("gives the calendar day behind each date field", () => {
    expect(buildOakDocDates({ incorporationDate: company.incorporationDate, today: new Date("2026-12-01T03:00:00Z") })).toEqual({
      "company.incorporationDate": "2026-03-02",
      "system.currentDate": "2026-12-01",
    });
  });
});

describe("describeUnsupportedOakDocTags", () => {
  it("names the parts Oakportal cannot fill yet, each once", () => {
    expect(describeUnsupportedOakDocTags(["company.name", "oakdoc.partial:abc", "oakdoc.partial:def"])).toEqual(["other Word sections"]);
    // Per-person answers and an engagement letter's agreement slots are filled, so they are no longer listed.
    expect(describeUnsupportedOakDocTags(["item.fee", "agreement.feeTable", "repeat.agreementEntities"])).toEqual([]);
  });
  it("is empty when everything can be filled", () => {
    expect(describeUnsupportedOakDocTags(["company.name", "resolution.items", "repeat.directors", "repeat.contacts.x", "repeat.officers.secretary", "repeat.signers", "oakdoc.signature.v1.provider", "agreement.agreementDate"])).toEqual([]);
  });
});

describe("Word template record", () => {
  const sha = "a".repeat(64);
  it("reads the file record and the custom field tags", () => {
    const json = { oakDoc: { storageKey: "ws/t/1", sha256: sha.toUpperCase(), fileName: "Letter.docx", fileSize: 10, fieldTags: ["custom.b", "company.name", "custom.a", "custom.a"] } };
    expect(readOakDocMetadata(json)).toMatchObject({ storageKey: "ws/t/1", sha256: sha, fileName: "Letter.docx" });
    expect(readOakDocAskedTags(json)).toEqual(["custom.a", "custom.b"]);
    expect(readOakDocAskedTags({ oakDoc: { ...json.oakDoc, fieldTags: ["company.name", "selectedDirector.name", "resolution.date", "company.address.block", "system.generatedBy", "selectedContact.name", "custom.x"] } })).toEqual([
      "custom.x",
      "resolution.date",
      "selectedDirector.name",
    ]);
  });
  it("is null without a usable file record", () => {
    expect(readOakDocMetadata({ oakDoc: { sha256: "x", storageKey: "k" } })).toBeNull();
    expect(readOakDocMetadata({ oakDoc: { sha256: sha } })).toBeNull();
    expect(readOakDocMetadata(null)).toBeNull();
    expect(readOakDocMetadata({ type: "doc" })).toBeNull();
  });
});
