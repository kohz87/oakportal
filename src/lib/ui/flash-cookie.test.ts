import { describe, expect, it } from "vitest";
import { FLASH_TEXT } from "./flash-cookie";

describe("FLASH_TEXT", () => {
  it("says Contact added and Contact saved after the contact forms redirect", () => {
    expect(FLASH_TEXT["contact-created"]).toBe("Contact added");
    expect(FLASH_TEXT["contact-saved"]).toBe("Contact saved");
  });
});
