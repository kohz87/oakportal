import { describe, expect, it } from "vitest";
import { silentDateNeed } from "./silent-date-need";

const NOBODY = { typed: "", agreed: "", activated: "" };
const word = (...fieldTags: string[]) => ({ oakDoc: { storageKey: "zz/letter.docx", sha256: "a".repeat(64), fieldTags } });
const draft = { status: "DRAFT", content: "", contentJson: null as unknown, liveState: null, placeholderData: { "agreement.effectiveDate": "25 Nov 2026" } };

// S2: the values a document was filled with hold every field there is, so a document that prints no effective date was asked about one.
describe("silentDateNeed", () => {
  it("asks about a Word file only when that file has the field", () => {
    expect(silentDateNeed({ ...draft, contentJson: word("company.name", "agreement.agreementDate") }, NOBODY)).toBeNull();
    expect(silentDateNeed({ ...draft, contentJson: word("agreement.effectiveDate") }, NOBODY)).toBe("It was made with 25 Nov 2026 as the effective date, but the agreement says on signing. Make it again, or check that the date is right.");
  });
  it("asks about an older text only when the text shows that day", () => {
    expect(silentDateNeed({ ...draft, content: "<p>ZZ no effective date in this text</p>" }, NOBODY)).toBeNull();
    expect(silentDateNeed({ ...draft, content: "<p>From 25th November 2026</p>" }, NOBODY)).toContain("the agreement says on signing");
    expect(silentDateNeed({ ...draft, content: "<p>From 25 Nov 2026</p>" }, { ...NOBODY, activated: "10 Dec 2026" })).toContain("the agreement says 10 Dec 2026");
  });
  it("asks nothing when the date is right, for no agreement, and of a finalised document", () => {
    const one = { ...draft, content: "<p>25 Nov 2026</p>" };
    expect(silentDateNeed(one, { ...NOBODY, agreed: "25 Nov 2026" })).toBeNull();
    expect(silentDateNeed(one, undefined)).toBeNull();
    expect(silentDateNeed({ ...one, status: "FINALIZED" }, NOBODY)).toBeNull();
  });
});
