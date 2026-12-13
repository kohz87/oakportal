import { describe, expect, it } from "vitest";
import { signerStatusKey } from "./signer-status-key";

const signer = { id: "r1", status: "NOTIFIED", viewedAt: null, linkAvailable: true };
const shared = { status: "SENT", deliveryMethod: "SHARE_LINK" };
const emailed = { status: "IN_PROGRESS", deliveryMethod: "EMAIL" };
const none = new Set<string>();

describe("signerStatusKey", () => {
  it("says Link ready for a link nobody was emailed, until the signer opens it", () => {
    expect(signerStatusKey(signer, shared, none)).toBe("Link ready");
    expect(signerStatusKey(signer, emailed, new Set(["r1"]))).toBe("Link ready");
    expect(signerStatusKey({ ...signer, viewedAt: new Date("2026-12-01T00:00:00Z") }, shared, none)).toBe("NOTIFIED");
  });

  it("says Waiting with no stored link, and Not signed once the envelope has stopped", () => {
    expect(signerStatusKey({ ...signer, linkAvailable: false }, shared, none)).toBe("Waiting");
    for (const status of ["DECLINED", "VOIDED", "EXPIRED"]) expect(signerStatusKey(signer, { ...shared, status }, none)).toBe("Not signed");
  });

  it("keeps the stored status for an emailed signer and for every other status", () => {
    expect(signerStatusKey(signer, emailed, none)).toBe("NOTIFIED");
    expect(signerStatusKey(signer, { ...emailed, status: "DECLINED" }, none)).toBe("NOTIFIED");
    for (const status of ["QUEUED", "VIEWED", "SIGNED", "DECLINED"]) expect(signerStatusKey({ ...signer, status }, shared, none)).toBe(status);
  });
});
