import { describe, expect, it } from "vitest";
import { readSsicCsv } from "./read-ssic-csv";

describe("readSsicCsv", () => {
  it("reads a file with a header row and does not count the header", () => {
    const result = readSsicCsv("code,description\n62011,Software development\n");
    expect(result).toEqual({ rows: [{ code: "62011", description: "Software development" }], skipped: 0, duplicates: 0, tooMany: false });
  });

  it("reads a file with no header row", () => {
    expect(readSsicCsv("62011,Software development").rows).toEqual([{ code: "62011", description: "Software development" }]);
  });

  it("skips section letters, divisions and short classes, and counts them", () => {
    const result = readSsicCsv("A,Agriculture\n01,Crop production\n0111,Growing of cereals\n62011,Software development");
    expect(result.rows.map((row) => row.code)).toEqual(["62011"]);
    expect(result.skipped).toBe(3);
  });

  it("skips a row with a blank description", () => {
    const result = readSsicCsv("62011,\n62012,Computer programming");
    expect(result.rows.map((row) => row.code)).toEqual(["62012"]);
    expect(result.skipped).toBe(1);
  });

  it("keeps a description with a quoted comma", () => {
    expect(readSsicCsv('62012,"Computer programming, consultancy"').rows[0]?.description).toBe("Computer programming, consultancy");
  });

  it("collapses repeated duplicates to the last description and counts them", () => {
    const result = readSsicCsv("62011,First\n62011,Second");
    expect(result.rows).toEqual([{ code: "62011", description: "Second" }]);
    expect(result.duplicates).toBe(1);
  });

  it("keeps a leading zero", () => {
    expect(readSsicCsv("01111,Growing of paddy").rows[0]?.code).toBe("01111");
  });

  it("skips a 4-digit code rather than padding it", () => {
    const result = readSsicCsv("1111,Something");
    expect(result.rows).toEqual([]);
    expect(result.skipped).toBe(1);
  });

  it("refuses more than 5,000 data rows", () => {
    const text = Array.from({ length: 5001 }, (_, index) => String(10000 + (index % 90000)) + ",Row " + index).join("\n");
    expect(readSsicCsv(text)).toEqual({ rows: [], skipped: 0, duplicates: 0, tooMany: true });
  });

  it("every returned code is five digits and unique", () => {
    const text = ["62011,A", "1,B", "62011,C", "01111,D", "abcde,E", "99999,F"].join("\n");
    const { rows } = readSsicCsv(text);
    for (const row of rows) expect(row.code).toMatch(/^\d{5}$/);
    expect(new Set(rows.map((row) => row.code)).size).toBe(rows.length);
  });
});
