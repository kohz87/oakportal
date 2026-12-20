import { describe, expect, it } from "vitest";
import { parsePresetCsv } from "./parse-preset-csv";

describe("parsePresetCsv", () => {
  it("value,label rows", () => {
    expect(parsePresetCsv("value,label\nAA,Made up one\nBB,Made up two").options).toEqual([
      { value: "AA", label: "Made up one" },
      { value: "BB", label: "Made up two" },
    ]);
  });

  it("a label-only file uses the label as the value", () => {
    expect(parsePresetCsv("label\nRed\nBlue").options).toEqual([
      { value: "Red", label: "Red" },
      { value: "Blue", label: "Blue" },
    ]);
  });

  it("a BOM is dropped", () => {
    expect(parsePresetCsv("\uFEFFvalue,label\nAA,Made up").options).toEqual([{ value: "AA", label: "Made up" }]);
  });

  it("quoted commas and line breaks", () => {
    expect(parsePresetCsv('value,label\nAA,"Made up, with comma\nand break"').options).toEqual([
      { value: "AA", label: "Made up, with comma\nand break" },
    ]);
  });

  it("an unknown header is refused", () => {
    expect(parsePresetCsv("code,name\nAA,Made up").errors[0]?.message).toBe("the header must be label, or value,label.");
  });

  it("a header with no rows is refused", () => {
    expect(parsePresetCsv("value,label\n\n").errors).toEqual([{ row: 0, message: "The file has no choices." }]);
    expect(parsePresetCsv("label").options).toEqual([]);
  });

  it("no header is refused", () => {
    expect(parsePresetCsv("").errors[0]?.message).toBe("the file has no header row.");
  });

  it("a duplicate value is rejected with its row number", () => {
    const result = parsePresetCsv("value,label\nAA,One\nAA,Two");
    expect(result.errors).toEqual([{ row: 3, column: "value", message: 'the value "AA" is repeated.' }]);
    expect(result.options).toEqual([]);
  });

  it("a blank label is rejected", () => {
    expect(parsePresetCsv("value,label\nAA,").errors[0]).toEqual({ row: 2, column: "label", message: "the label is empty." });
  });

  it("value over 200 and label over 500 are rejected", () => {
    const longValue = parsePresetCsv(`value,label\n${"v".repeat(201)},Made up`);
    expect(longValue.errors[0]?.message).toBe("the value is over 200 characters.");
    const longLabel = parsePresetCsv(`value,label\nAA,${"l".repeat(501)}`);
    expect(longLabel.errors[0]?.message).toBe("the label is over 500 characters.");
  });

  it("more than 5000 rows are refused", () => {
    const rows = Array.from({ length: 5001 }, (_, i) => "R" + i + ",Label " + i).join("\n");
    expect(parsePresetCsv("value,label\n" + rows).errors[0]?.message).toBe("the list has more than 5000 rows.");
  });

  it("a file over 5 MB is refused", () => {
    const big = "label\n" + "x".repeat(5_000_001);
    expect(parsePresetCsv(big).errors[0]?.message).toBe("the file is over 5 MB.");
  });

  it("blank lines are skipped", () => {
    expect(parsePresetCsv("label\n\nRed\n\n").options).toEqual([{ value: "Red", label: "Red" }]);
  });

  it("row numbers count the header as row 1", () => {
    expect(parsePresetCsv("value,label\nAA,One\n,Two").errors[0]?.row).toBe(3);
  });
});
