import { describe, expect, it } from "vitest";
import type { RedactedCapture } from "./capture-redacted-values";
import { applyRedactedValues } from "./apply-redacted-values";
import type { BackupRow } from "./restore-types";

const live = (rows: Record<string, Record<string, unknown>[]>): RedactedCapture =>
  new Map(Object.entries(rows).map(([model, list]) => [model, new Map(list.map((row) => [String(row.id), row]))]));

describe("applyRedactedValues", () => {
  it("puts the live attachments and bodies back into a backup row", () => {
    const capture = live({
      OutboxEmail: [{ id: "o1", textBody: "live text", htmlBody: "<p>live</p>", attachments: [{ name: "A (signed).pdf", storedFileId: "f1", size: 10 }] }],
    });
    const rows: Record<string, BackupRow[]> = { OutboxEmail: [{ id: "o1", textBody: "", htmlBody: null, attachments: null }] };
    const result = applyRedactedValues(rows, capture);
    expect(rows.OutboxEmail![0]).toEqual({ id: "o1", textBody: "live text", htmlBody: "<p>live</p>", attachments: [{ name: "A (signed).pdf", storedFileId: "f1", size: 10 }] });
    expect(result).toEqual({ kept: 3, leftEmpty: 0 });
  });

  it("does not count a row as left empty when the live value is genuinely null (a mail without files)", () => {
    const capture = live({ OutboxEmail: [{ id: "o2", textBody: "live text", htmlBody: "<p>live</p>", attachments: null }] });
    const rows: Record<string, BackupRow[]> = { OutboxEmail: [{ id: "o2", textBody: "", htmlBody: null, attachments: null }] };
    expect(applyRedactedValues(rows, capture).leftEmpty).toBe(0);
  });

  it("counts a row whose live copy no longer exists as left empty", () => {
    const rows: Record<string, BackupRow[]> = { OutboxEmail: [{ id: "gone", textBody: "", htmlBody: null, attachments: null }] };
    expect(applyRedactedValues(rows, live({})).leftEmpty).toBe(1);
  });

  it("still counts a link row whose hash differs from the live one", () => {
    const capture = live({ ClientRequest: [{ id: "c1", publicTokenEncrypted: "enc", publicTokenHash: "hash-new" }] });
    const rows: Record<string, BackupRow[]> = { ClientRequest: [{ id: "c1", publicTokenEncrypted: null, publicTokenHash: "hash-old" }] };
    expect(applyRedactedValues(rows, capture)).toEqual({ kept: 0, leftEmpty: 1 });
  });
});
