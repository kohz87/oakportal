import { describe, expect, it } from "vitest";
import { collapseCertificateEvents, type CertificateEventLine } from "./collapse-certificate-events";

const line = (label: string, minute: number): CertificateEventLine => ({ at: new Date(Date.UTC(2026, 10, 1, 9, minute)), label, who: null, ip: null });

describe("collapseCertificateEvents", () => {
  it("folds a run of corrections into one line with a count, at the last one's time", () => {
    const out = collapseCertificateEvents([line("Envelope created", 0), ...[1, 2, 3].map((m) => line("Corrected", m)), line("Sent for signature", 4)]);
    expect(out.map((l) => l.label)).toEqual(["Envelope created", "Corrected (3 changes)", "Sent for signature"]);
    expect(out[1]!.at).toEqual(line("x", 3).at);
  });
  it("keeps a single correction as it is and starts a new run after another event", () => {
    const out = collapseCertificateEvents([line("Corrected", 1), line("Signed", 2), line("Corrected", 3), line("Corrected", 4)]);
    expect(out.map((l) => l.label)).toEqual(["Corrected", "Signed", "Corrected (2 changes)"]);
  });
  it("does not fold a signer unlock", () => {
    const out = collapseCertificateEvents([line("Corrected", 1), line("Signer unlocked", 2), line("Signer unlocked", 3)]);
    expect(out.map((l) => l.label)).toEqual(["Corrected", "Signer unlocked", "Signer unlocked"]);
  });
});
