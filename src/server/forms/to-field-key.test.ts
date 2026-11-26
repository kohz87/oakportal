import { describe, expect, it } from "vitest";
import { slugify } from "./slugify";
import { toFieldKey } from "./to-field-key";

describe("answer keys and slugs", () => {
  it("makes a snake_case key from a label", () => {
    expect(toFieldKey("Full name (as in passport)")).toBe("full_name_as_in_passport");
    expect(toFieldKey("???")).toBe("field");
  });

  it("makes a URL slug and falls back to form", () => {
    expect(slugify("KYC/CDD Individual Declaration Form")).toBe("kyc-cdd-individual-declaration-form");
    expect(slugify("!!!")).toBe("form");
  });
});
