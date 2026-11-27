import { describe, expect, it } from "vitest";
import { collapseCertificateEvents, type CertificateEventLine } from "./collapse-certificate-events";

const line = (label: string, minute: number, extra: Partial<CertificateEventLine> = {}): CertificateEventLine => ({
  at: new Date(Date.UTC(2026, 10, 1, 9, minute)),
  label,
  who: null,
  ip: null,
  correction: label === "Corrected" || label === "Draft edited",
  ...extra,
});

describe("collapseCertificateEvents", () => {
  it("folds a run of corrections into one line with a count, spanning first to last", () => {
    const out = collapseCertificateEvents([line("Envelope created", 0), ...[1, 2, 3].map((m) => line("Corrected", m)), line("Sent for signature", 4)]);
    expect(out.map((l) => l.label)).toEqual(["Envelope created", "Corrected (3 changes)", "Sent for signature"]);
    expect(out[1]!.at).toEqual(line("x", 1).at);
    expect(out[1]!.until).toEqual(line("x", 3).at);
  });
  it("keeps a single correction as it is and starts a new run after another event", () => {
    const out = collapseCertificateEvents([line("Corrected", 1), line("Signed", 2), line("Corrected", 3), line("Corrected", 4)]);
    expect(out.map((l) => l.label)).toEqual(["Corrected", "Signed", "Corrected (2 changes)"]);
  });
  it("does not fold a signer unlock", () => {
    const out = collapseCertificateEvents([line("Corrected", 1), line("Signer unlocked", 2), line("Signer unlocked", 3)]);
    expect(out.map((l) => l.label)).toEqual(["Corrected", "Signer unlocked", "Signer unlocked"]);
  });
  it("does not fold corrections with a different who or IP", () => {
    const out = collapseCertificateEvents([
      line("Corrected", 1, { ip: "203.0.113.7" }),
      line("Corrected", 2, { ip: "203.0.113.7" }),
      line("Corrected", 3, { ip: "198.51.100.4" }),
      line("Corrected", 4, { ip: "198.51.100.4", who: "Mei Ling Tan" }),
    ]);
    expect(out.map((l) => l.label)).toEqual(["Corrected (2 changes)", "Corrected", "Corrected"]);
  });
  it("does not fold edits by different staff members, even from one address", () => {
    const out = collapseCertificateEvents([
      line("Draft edited", 1, { ip: "203.0.113.7", actor: "user-1", draft: true }),
      line("Draft edited", 2, { ip: "203.0.113.7", actor: "user-1", draft: true }),
      line("Draft edited", 3, { ip: "203.0.113.7", actor: "user-2", draft: true }),
    ]);
    expect(out.map((l) => l.label)).toEqual(["Draft edited (2 changes)", "Draft edited"]);
  });
  it("keeps draft edits and after-send corrections as separate runs", () => {
    const out = collapseCertificateEvents([
      line("Draft edited", 1, { draft: true }),
      line("Draft edited", 2, { draft: true }),
      line("Corrected", 3),
      line("Corrected", 4),
    ]);
    expect(out.map((l) => l.label)).toEqual(["Draft edited (2 changes)", "Corrected (2 changes)"]);
  });
});
