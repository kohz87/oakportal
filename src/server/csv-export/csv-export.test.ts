import { describe, expect, it } from "vitest";
import { ACRA_COLUMN_DEFS } from "@/app/(staff)/acra/_lib/acra-columns";
import { buildAcraCsv } from "@/app/(staff)/acra/_lib/build-acra-csv";
import { buildAcraRow } from "@/app/(staff)/acra/_lib/build-acra-row";
import { buildCsv } from "./build-csv";
import { csvDownloadResponse } from "./csv-download-response";
import { csvFileName } from "./csv-file-name";
import { acraExportSchema } from "./schemas";

describe("buildCsv", () => {
  it("quotes every cell, keeps commas and quotes, and ends lines with CRLF", () => {
    const csv = buildCsv(["A", "B"], [['Kopi Lane, "Holdings"', null]]);
    expect(csv).toBe('"A","B"\r\n"Kopi Lane, ""Holdings""",""\r\n');
  });

  it("neutralises formula injection in every cell", () => {
    for (const bad of ["=1+1", "+SUM(A1)", "-2+3", "@cmd", "\tTab", "\rCR"]) {
      expect(buildCsv(["H"], [[bad]]).split("\r\n")[1]).toBe('"\'' + bad + '"');
    }
    expect(buildCsv(["H"], [["Mei Ling Tan"]])).toContain('"Mei Ling Tan"');
  });
});

describe("csvFileName", () => {
  it("adds the Singapore date and a safe slug", () => {
    const now = new Date("2026-11-27T17:00:00Z");
    expect(csvFileName("audit", "Kopi Lane Holdings Pte. Ltd.", now)).toBe("audit-kopi-lane-holdings-pte-ltd-2026-11-28.csv");
    expect(csvFileName("acra-records", "", now)).toBe("acra-records-2026-11-28.csv");
    expect(csvFileName("audit", '../"x"\r\n', now)).toBe("audit-x-2026-11-28.csv");
  });
});

describe("csvDownloadResponse", () => {
  it("sends UTF-8 with a BOM as a no-store attachment", async () => {
    const res = csvDownloadResponse({ fileName: "a.csv", csv: "x\r\n", truncated: true });
    expect(res.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="a.csv"');
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Export-Truncated")).toBe("true");
    expect([...new Uint8Array(await res.arrayBuffer()).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  });
});

describe("acraExportSchema", () => {
  it("ignores a one-character search, like the page", () => {
    expect(acraExportSchema.parse({ query: " k " }).query).toBe("");
    expect(acraExportSchema.parse({ query: " ko " }).query).toBe("ko");
    expect(acraExportSchema.parse({}).query).toBe("");
  });
});

describe("buildAcraCsv", () => {
  it("writes every table column, the calculated FYE too, and guards names that look like formulas", () => {
    const row = buildAcraRow(
      {
        uen: "201812345K",
        entityName: "=Kopi Lane",
        entityType: "LOCAL COMPANY",
        entityStatus: "Live",
        companyTypeDescription: "Private Company Limited By Shares",
        registrationIncorporateDate: "2013-11-27",
        accountDueDate: "2027-07-31",
        annualReturnDate: "na",
        primarySsicCode: "56101",
        primarySsicDescription: "Restaurants",
        secondarySsicCode: null,
        secondarySsicDescription: null,
        address: null,
        postalCode: "123456",
        block: null,
        streetName: null,
        levelNo: null,
        unitNo: null,
        buildingName: null,
        noOfOfficers: "2",
        formerEntityName1: null,
        uenOfAuditFirm1: null,
        dataAsOf: "2026-12-15T00:00:00Z",
      },
      "",
    );
    const [header, line] = buildAcraCsv([row]).split("\r\n");
    expect(header).toBe(ACRA_COLUMN_DEFS.map((column) => '"' + column.label + '"').join(","));
    expect(header).toContain('"FYE (calculated)"');
    expect(line).toBe(
      '"201812345K","\'=Kopi Lane","Local company","Private Company Limited By Shares","Live","27 Nov 2013","31 Jul 2027","","31 Dec","56101 Restaurants","","","123456","","","","","","2","","","15 Dec 2026"',
    );
  });
});
