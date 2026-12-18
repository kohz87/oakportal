import { describe, expect, it } from "vitest";
import { parseCsvText } from "./parse-csv-text";

describe("parseCsvText", () => {
  it("reads simple rows", () => {
    expect(parseCsvText("code,description\n62011,Software development")).toEqual([
      ["code", "description"],
      ["62011", "Software development"],
    ]);
  });

  it("keeps a comma inside quotes in one cell", () => {
    expect(parseCsvText('62012,"Computer programming, consultancy"')).toEqual([["62012", "Computer programming, consultancy"]]);
  });

  it("reads a doubled quote as one quote", () => {
    expect(parseCsvText('1,"Say ""hi"""')).toEqual([["1", 'Say "hi"']]);
  });

  it("accepts CRLF line endings", () => {
    expect(parseCsvText("a,b\r\nc,d\r\n")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("drops a leading byte-order mark", () => {
    expect(parseCsvText("﻿code,description")).toEqual([["code", "description"]]);
  });

  it("keeps a line break inside quotes inside the cell", () => {
    expect(parseCsvText('x,"line one\nline two"\ny,z')).toEqual([
      ["x", "line one\nline two"],
      ["y", "z"],
    ]);
  });

  it("keeps empty cells", () => {
    expect(parseCsvText("a,,c")).toEqual([["a", "", "c"]]);
  });

  it("ignores a blank trailing line and does not trim cells", () => {
    expect(parseCsvText(" 62011 , Software \n\n")).toEqual([[" 62011 ", " Software "]]);
  });

  it("does not throw on an unclosed quote; the rest of the text is the cell", () => {
    expect(parseCsvText('a,"never closed, still going\nnext line')).toEqual([["a", "never closed, still going\nnext line"]]);
  });
});
