import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AUTO_APPLY_KEYS } from "./auto-apply-keys";
import { COMPANY_KEY_PREFIX, COMPANY_PROFILE_KEYS, CONTACT_FIELD_KEYS, CONTACT_KEY_PREFIX, keyWithin } from "./appliers/field-keys";

// The allowlist is a literal list. Every key must be one the appliers accept, must have a live reader (so a blank value can be checked
// against the record), and must not be in a family that is never auto-applied.
describe("AUTO_APPLY_KEYS", () => {
  it("holds only keys the contact or company service accepts", () => {
    for (const fieldKey of AUTO_APPLY_KEYS) {
      const accepted = fieldKey.startsWith(CONTACT_KEY_PREFIX)
        ? CONTACT_FIELD_KEYS.includes(keyWithin(fieldKey, CONTACT_KEY_PREFIX))
        : fieldKey.startsWith(COMPANY_KEY_PREFIX) && COMPANY_PROFILE_KEYS.includes(keyWithin(fieldKey, COMPANY_KEY_PREFIX));
      expect(accepted, fieldKey).toBe(true);
    }
  });

  it("holds only keys that loadLiveFieldValues can read, and no key from a forbidden family", () => {
    expect([...AUTO_APPLY_KEYS].sort()).toEqual(
      [
        "company.primarySsicCode",
        "company.primarySsicDescription",
        "company.registrationDate",
        "contact.fullAddress",
        "contact.nationality",
      ].sort(),
    );
    for (const fieldKey of AUTO_APPLY_KEYS) {
      expect(/^(newContact|newCompany|vault|envelope|service)\./.test(fieldKey) || fieldKey.includes("idNumber")).toBe(false);
    }
  });

  it("holds no key whose write changes financial periods or deadlines (DECISIONS 23)", () => {
    // Read from the service that writes them: the fields its datesChanged check compares are the ones that move periods.
    const source = readFileSync(join(__dirname, "../companies/update-company.ts"), "utf8");
    const block = /datesChanged =\n([\s\S]*?);\n/.exec(source)?.[1] ?? "";
    const periodKeys = [...new Set([...block.matchAll(/before\.(\w+)/g)].map((match) => "company." + match[1]))];
    expect(periodKeys).toContain("company.incorporationDate");
    expect(periodKeys.length).toBeGreaterThanOrEqual(3);
    for (const fieldKey of periodKeys) expect(AUTO_APPLY_KEYS).not.toContain(fieldKey);
  });

  it("has no duplicates", () => {
    expect(new Set(AUTO_APPLY_KEYS).size).toBe(AUTO_APPLY_KEYS.length);
  });
});
