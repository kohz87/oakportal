import { describe, expect, it } from "vitest";
import { FLASH_TEXT } from "./flash-cookie";
import { readFlashText } from "./read-flash-text";

describe("readFlashText", () => {
  it("turns the waiting code into its fixed text", () => {
    expect(readFlashText("theme=dark; op_flash=company-saved; other=1")).toBe("Company saved");
  });
  it("gives null when there is none or it is empty", () => {
    expect(readFlashText("theme=dark")).toBeNull();
    expect(readFlashText("")).toBeNull();
    expect(readFlashText("op_flash=")).toBeNull();
  });
  it("never shows free text: an unknown code, or a name from the object itself, gives null", () => {
    expect(readFlashText("op_flash=Please%20click%20here")).toBeNull();
    expect(readFlashText("op_flash=toString")).toBeNull();
    expect(readFlashText("op_flash=__proto__")).toBeNull();
  });
  it("is not fooled by another cookie that ends the same way", () => {
    expect(readFlashText("not_op_flash=company-saved")).toBeNull();
  });
  it("has plain sentence-case text for every code", () => {
    for (const text of Object.values(FLASH_TEXT)) expect(text).toMatch(/^[A-Z][a-z]/);
  });
});
