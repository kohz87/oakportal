import { describe, expect, it } from "vitest";
import * as enums from "@/generated/prisma/enums";
import { codeLabel } from "./code-label";

// Values that are real capital-letter words (acronyms), so they correctly read the same.
const ACRONYM_VALUES = new Set(["ACRA", "NRIC", "FIN", "MCP", "SMS", "GST", "UEN", "SMTP"]);

describe("codeLabel", () => {
  it("writes codes as plain words", () => {
    expect(codeLabel("PROSPECT")).toBe("Prospect");
    expect(codeLabel("REGISTERED_OFFICE")).toBe("Registered office");
    expect(codeLabel("ORDINARY")).toBe("Ordinary");
    expect(codeLabel("SECRETARY")).toBe("Secretary");
    expect(codeLabel("BIZFILE")).toBe("BizFile");
    expect(codeLabel("E_SIGNED_PACKAGE")).toBe("E-signed package");
    expect(codeLabel("EMAIL_CHANNEL")).toBe("Email");
    expect(codeLabel("SHAREPOINT")).toBe("SharePoint");
    expect(codeLabel("SCORE")).toBe("Score");
    expect(codeLabel("SMTP")).toBe("SMTP");
  });
  it("leaves words alone and copes with nothing", () => {
    expect(codeLabel("Kopi Lane Holdings")).toBe("Kopi Lane Holdings");
    expect(codeLabel("completed")).toBe("completed");
    expect(codeLabel(null)).toBe("");
  });
  it("gives every database enum value a label that is not a code", () => {
    const bad: string[] = [];
    for (const group of Object.values(enums)) {
      if (typeof group !== "object" || !group) continue;
      for (const value of Object.values(group as Record<string, string>)) {
        const label = codeLabel(value);
        if (ACRONYM_VALUES.has(value)) continue;
        if (label === value && /_|^[A-Z]{4,}$/.test(value)) bad.push(value);
        if (/^[A-Z][A-Z0-9]*(_[A-Z0-9]+)+$/.test(label)) bad.push(value);
      }
    }
    expect(bad).toEqual([]);
  });
});
