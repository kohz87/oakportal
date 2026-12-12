import { describe, expect, it } from "vitest";
import { findSendProblems, type SendSnapshot } from "./find-send-problems";
import { findSendWarnings } from "./find-send-warnings";

// A draft that passes every blocking rule, so only the warnings can differ.
function snapshot(overrides: Partial<SendSnapshot> = {}): SendSnapshot {
  return {
    status: "DRAFT",
    signingOrder: "PARALLEL",
    deliveryMethod: "EMAIL",
    documents: [{ id: "d1", fileName: "Agreement.pdf" }],
    recipients: [{ id: "r1", name: "Ann Lee", type: "SIGNER", email: "ann@example.test", signingOrder: null, signingGroup: null }],
    assignments: [{ recipientId: "r1", documentId: "d1" }],
    fields: [{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }],
    ...overrides,
  };
}

describe("findSendWarnings", () => {
  it("finds nothing in supported scripts", () => {
    const names = ["محمد علي", "அருண் குமார", "शर्मा", "陈伟明", "山田太郎", "Nguyễn Văn Ân"];
    for (const name of names) {
      const s = snapshot({ recipients: [{ id: "r1", name, type: "SIGNER", email: null, signingOrder: null, signingGroup: null }] });
      expect(findSendWarnings(s)).toEqual([]);
    }
  });

  it("warns about a Korean signer name and leaves the blocking problems unchanged", () => {
    const s = snapshot({
      recipients: [{ id: "r1", name: "김민준", type: "SIGNER", email: "k@example.test", signingOrder: null, signingGroup: null }],
    });
    const warnings = findSendWarnings(s);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("김민준");
    expect(warnings[0]).toContain("on the certificate and signed PDFs: ");
    expect(findSendProblems(s)).toEqual([]);
  });

  it("names the document with an emoji in its name", () => {
    const warnings = findSendWarnings(snapshot({ documents: [{ id: "d1", fileName: "Offer 😀.pdf" }] }));
    expect(warnings).toEqual([
      'Document name "Offer 😀.pdf": these characters cannot be printed and will show as "?" on the certificate: 😀',
    ]);
  });

  it("does not throw without the optional fields", () => {
    expect(findSendWarnings(snapshot())).toEqual([]);
  });
});
