import { describe, expect, it } from "vitest";
import { xlsxColumnLetter } from "./xlsx-column-letter";

describe("xlsxColumnLetter", () => {
  it("counts columns the way a spreadsheet does", () => {
    expect(xlsxColumnLetter(0)).toBe("A");
    expect(xlsxColumnLetter(25)).toBe("Z");
    expect(xlsxColumnLetter(26)).toBe("AA");
    expect(xlsxColumnLetter(51)).toBe("AZ");
    expect(xlsxColumnLetter(52)).toBe("BA");
    expect(xlsxColumnLetter(39)).toBe("AN");
  });
});
