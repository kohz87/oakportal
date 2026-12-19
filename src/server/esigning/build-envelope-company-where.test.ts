import { describe, expect, it } from "vitest";
import { escapeLike } from "@/lib/db/escape-like";
import { buildEnvelopeCompanyWhere } from "./build-envelope-company-where";

describe("buildEnvelopeCompanyWhere", () => {
  it("is null when nothing, or only spaces, was typed", () => {
    expect(buildEnvelopeCompanyWhere(null)).toBeNull();
    expect(buildEnvelopeCompanyWhere(undefined)).toBeNull();
    expect(buildEnvelopeCompanyWhere("")).toBeNull();
    expect(buildEnvelopeCompanyWhere("   ")).toBeNull();
  });

  it("matches the company name, in any case, with the text trimmed", () => {
    expect(buildEnvelopeCompanyWhere("  ZZ UX TEST Alpha ")).toEqual({
      company: { is: { name: { contains: "ZZ UX TEST Alpha", mode: "insensitive" } } },
    });
  });

  it("escapes % and _ so they match literally", () => {
    const where = buildEnvelopeCompanyWhere("50%_off");
    expect(where?.company.is.name.contains).toBe(escapeLike("50%_off"));
    expect(where?.company.is.name.contains).toBe("50\\%\\_off");
  });

  it("searches the company name only, never the title or the recipients", () => {
    expect(JSON.stringify(buildEnvelopeCompanyWhere("ZZ UX TEST"))).not.toContain("OR");
  });
});
