import { describe, expect, it } from "vitest";
import { plainAuditSummary } from "./plain-audit-summary";

describe("plainAuditSummary", () => {
  it("turns (s) into a plural or singular by the number before it", () => {
    expect(plainAuditSummary("Set 1 recipient(s) on Board resolution")).toBe("Set 1 recipient on Board resolution");
    expect(plainAuditSummary("Placed 2 field(s) on Board resolution")).toBe("Placed 2 fields on Board resolution");
    expect(plainAuditSummary("Sent Board resolution to 3 signer(s)")).toBe("Sent Board resolution to 3 signers");
    expect(plainAuditSummary("Merged 2 contact(s) into Mei Ling Tan")).toBe("Merged 2 contacts into Mei Ling Tan");
    expect(plainAuditSummary("Accepted 4 change(s) shown on the page")).toBe("Accepted 4 changes shown on the page");
  });

  it("handles (es) and a count of zero", () => {
    expect(plainAuditSummary("Found 1 match(es)")).toBe("Found 1 match");
    expect(plainAuditSummary("Found 2 match(es)")).toBe("Found 2 matches");
    expect(plainAuditSummary("Read invoice details: 3 line(s), 0 totals finding(s)")).toBe("Read invoice details: 3 lines, no totals findings");
  });

  it("drops a bracket that only says there were no findings", () => {
    expect(plainAuditSummary("Changed the financial details of a.pdf (0 totals finding(s))")).toBe("Changed the financial details of a.pdf");
    expect(plainAuditSummary("Changed the financial details of a.pdf (2 totals finding(s))")).toBe("Changed the financial details of a.pdf (2 totals findings)");
  });

  it("writes delivery codes as plain words", () => {
    expect(plainAuditSummary("Set delivery for Engagement letter to EMAIL")).toBe("Set delivery for Engagement letter to email");
    expect(plainAuditSummary("Set delivery for Engagement letter to SHARE_LINK")).toBe("Set delivery for Engagement letter to share link");
  });

  it("never lowercases other code-like tokens such as SG_ECI", () => {
    expect(plainAuditSummary("Filed SG_ECI for Kopi Lane Holdings")).toBe("Filed SG_ECI for Kopi Lane Holdings");
    expect(plainAuditSummary("Set delivery to SHARE_LINK and form SG_ECI")).toBe("Set delivery to share link and form SG_ECI");
  });

  it("leaves other text alone, including upper-case names", () => {
    expect(plainAuditSummary("Synced ACRA records for Kopi Lane Holdings")).toBe("Synced ACRA records for Kopi Lane Holdings");
  });
});
