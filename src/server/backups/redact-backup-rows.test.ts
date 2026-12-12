import { describe, expect, it } from "vitest";
import { redactBackupRows as redactRows } from "./redact-backup-rows";

// Typed view of the rows the redactor returns, for assertions.
const redactBackupRows = (model: string, rows: Record<string, unknown>[]) => redactRows(model, rows) as Record<string, unknown>[];

describe("redactBackupRows", () => {
  it("blanks the outbox message bodies and keeps the rest of the row", () => {
    const rows = [{ id: "o1", subject: "Made-up subject", textBody: "Secret body", htmlBody: "<p>Secret</p>" }];
    const [row] = redactBackupRows("OutboxEmail", rows);
    expect(row).toEqual({ id: "o1", subject: "Made-up subject", textBody: "", htmlBody: null });
    expect(JSON.stringify(row)).not.toContain("Secret");
  });

  it("blanks the outbox attachment list, whose file names may be private", () => {
    const [row] = redactBackupRows("OutboxEmail", [{ id: "o4", attachments: [{ name: "Kopi offer (signed).pdf", storedFileId: "f1", size: 10 }] }]);
    expect(row).toEqual({ id: "o4", attachments: null });
  });

  it("blanks encrypted link-token copies and keeps the lookup hashes", () => {
    const [row] = redactBackupRows("ClientRequest", [
      { id: "r1", publicTokenHash: "abc", publicTokenEncrypted: "cipher" },
    ]);
    expect(row).toEqual({ id: "r1", publicTokenHash: "abc", publicTokenEncrypted: null });
  });

  it("uses an empty string for a required encrypted column", () => {
    const [row] = redactBackupRows("FormDraft", [{ id: "d1", draftTokenHash: "h", draftTokenEncrypted: "cipher" }]);
    expect(row.draftTokenEncrypted).toBe("");
  });

  it("does not add a column the row does not have", () => {
    const [row] = redactBackupRows("OutboxEmail", [{ id: "o2", subject: "Made-up" }]);
    expect(row).toEqual({ id: "o2", subject: "Made-up" });
  });

  it("returns other models unchanged and does not mutate the input", () => {
    const company = { id: "c1", name: "Kopi Lane Holdings" };
    const rows = [company];
    expect(redactBackupRows("Company", rows)).toBe(rows);
    const outbox = [{ id: "o3", textBody: "keep me out" }];
    redactBackupRows("OutboxEmail", outbox);
    expect(outbox[0].textBody).toBe("keep me out");
  });
});
