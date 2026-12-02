import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { readParameterValues } from "./read-parameter-values";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
}

const definitions = [
  { key: "headcount", type: "INTEGER", validation: null },
  { key: "rate", type: "DECIMAL", validation: null },
  { key: "dormant", type: "BOOLEAN", validation: null },
  { key: "dueDate", type: "DATE", validation: null },
];

describe("readParameterValues", () => {
  it("converts each field to its type and skips blanks", () => {
    const values = readParameterValues(
      form({ "param:headcount": "12", "param:rate": "0.5", "param:dormant": "false", "param:dueDate": "2027-01-31", "param:rate2": "" }),
      definitions,
    );
    expect(values).toEqual({ headcount: 12, rate: 0.5, dormant: false, dueDate: "2027-01-31" });
  });

  it("skips blank fields so they keep their saved value", () => {
    expect(readParameterValues(form({ "param:headcount": "  " }), definitions)).toEqual({});
  });

  it("reports a value that does not fit its type", () => {
    expect(() => readParameterValues(form({ "param:headcount": "12.5" }), definitions)).toThrow(ValidationError);
  });

  it("answers a made-up date with the shared real-date message instead of crashing", () => {
    try {
      readParameterValues(form({ "param:dueDate": "2026-13-45" }), definitions);
      throw new Error("should have refused");
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).fieldErrors.dueDate).toEqual(["Enter a real date, like 15 Mar 2027."]);
    }
  });
});
