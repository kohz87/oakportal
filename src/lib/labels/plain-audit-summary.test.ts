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

  it("writes the codes older entries hold in the fixed places as plain words", () => {
    expect(plainAuditSummary("Stage of Kopi Lane Holdings changed from PROSPECT to ONBOARDING")).toBe("Stage of Kopi Lane Holdings changed from prospect to onboarding");
    expect(plainAuditSummary("Set REGISTERED_OFFICE address")).toBe("Set registered office address");
    expect(plainAuditSummary("Saved share capital (ORDINARY)")).toBe("Saved share capital (ordinary)");
    expect(plainAuditSummary("Linked Mei Ling Tan to Kopi Lane as SECRETARY")).toBe("Linked Mei Ling Tan to Kopi Lane as secretary");
    expect(plainAuditSummary("Ended Mei Ling Tan as SECRETARY at Kopi Lane")).toBe("Ended Mei Ling Tan as secretary at Kopi Lane");
  });

  it("leaves names, file names, addresses and other capitals exactly as stored", () => {
    for (const text of [
      "Renamed to ACTIVE",
      "Renamed company to NOTE",
      "ABC (CORPORATE) PTE LTD",
      "TAN & PARTNERSHIP",
      'Deleted "WEBSITE"',
      "WEBSITE",
      "Uploaded BANK_STATEMENT_JAN.pdf",
      "Uploaded ACRA_BIZFILE_2026.pdf",
      "Emailed JOHN_DOE@ACME.COM",
      "Filed RECEIPT_VOUCHER_001",
      "Filed SG_ECI for Kopi Lane Holdings",
      "Connected SMTP",
      "Synced ACRA records for Kopi Lane Holdings",
      "Renamed pipeline to ONBOARDING",
    ]) {
      expect(plainAuditSummary(text), text).toBe(text);
    }
  });

  it("leaves other text alone, including upper-case names", () => {
    expect(plainAuditSummary("Synced ACRA records for Kopi Lane Holdings")).toBe("Synced ACRA records for Kopi Lane Holdings");
  });
});
