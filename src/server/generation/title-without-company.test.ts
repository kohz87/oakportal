import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildDocumentTitle } from "./build-document-title";
import { titleWithoutCompany } from "./title-without-company";

describe("titleWithoutCompany", () => {
  it("takes off what buildDocumentTitle put on, and nothing else, for any template, company and day", () => {
    const words = fc.array(fc.constantFrom("ZZ", "Notice", "of", "-", "Pte. Ltd.", "27 Dec 2026", "(a)", "Lantern"), { minLength: 1, maxLength: 6 }).map((all) => all.join(" "));
    fc.assert(
      fc.property(words, words, fc.date({ min: new Date("2000-01-01"), max: new Date("2099-12-31"), noInvalidDate: true }), (template, company, day) => {
        const title = buildDocumentTitle(template, company, day);
        expect(titleWithoutCompany(title, company)).toBe(template);
        expect(titleWithoutCompany(title, company + " Two")).toBe(title);
      }),
    );
  });

  it("leaves a title somebody wrote as it is", () => {
    for (const title of ["ZZ UX TEST Notice", "Notice for Lantern - 27 Dec 2026", "Notice - Lantern", "Lantern - 27 Dec 2026", " - Lantern - 27 Dec 2026"]) expect(titleWithoutCompany(title, "Lantern Pte. Ltd.")).toBe(title);
  });
});
