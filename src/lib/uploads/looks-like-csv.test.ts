import { describe, expect, it } from "vitest";
import { looksLikeCsv } from "./looks-like-csv";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("looksLikeCsv", () => {
  it("accepts plain CSV text with a .csv name", () => {
    expect(looksLikeCsv(bytes("a,b\n1,2\n"), "data.csv")).toBe(true);
  });

  it("accepts a leading byte order mark", () => {
    expect(looksLikeCsv(new Uint8Array([0xef, 0xbb, 0xbf, ...bytes("a,b\n")]), "data.csv")).toBe(true);
  });

  it("accepts an upper-case extension", () => {
    expect(looksLikeCsv(bytes("a,b\n"), "DATA.CSV")).toBe(true);
  });

  it("refuses text that is not UTF-8", () => {
    expect(looksLikeCsv(new Uint8Array([0xc3, 0x28, 0x0a]), "data.csv")).toBe(false);
  });

  it("refuses a NUL byte", () => {
    expect(looksLikeCsv(new Uint8Array([0x61, 0x00, 0x62]), "data.csv")).toBe(false);
  });

  it("refuses another extension", () => {
    expect(looksLikeCsv(bytes("a,b\n"), "x.txt")).toBe(false);
  });

  it("refuses an empty file", () => {
    expect(looksLikeCsv(new Uint8Array(0), "data.csv")).toBe(false);
  });
});
