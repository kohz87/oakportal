import { describe, expect, it } from "vitest";
import { isPlausibleEmail } from "./is-plausible-email";

describe("isPlausibleEmail", () => {
  it("accepts ordinary addresses, with spaces around them", () => {
    for (const text of ["mei@kopilane.sg", " mei.tan+work@mail.kopilane.com.sg "]) expect(isPlausibleEmail(text)).toBe(true);
  });
  it("refuses an address with no dotted name after the @, or no name before it", () => {
    for (const text of ["a@b", "a@b.c", "@kopilane.sg", "mei@", "mei kopilane.sg", "mei@@kopilane.sg", "mei@kopilane..sg", ""]) expect(isPlausibleEmail(text)).toBe(false);
  });
});
