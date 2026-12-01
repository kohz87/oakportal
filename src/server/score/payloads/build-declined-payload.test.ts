import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { assertNoSensitiveText } from "@/lib/score/assert-no-sensitive-text";
import { readableEnvelopeTitle } from "@/lib/labels/readable-envelope-title";
import { buildDeclinedPayload } from "./build-declined-payload";

const state = vi.hoisted(() => ({ envelope: null as unknown }));
vi.mock("@/server/esigning/get-envelope", () => ({ getEnvelope: async () => state.envelope }));
vi.mock("../app-link", () => ({ appLink: (path: string) => "https://portal.example" + path }));

const CODE = "39fa0ed3-334c-4e0a-9d7e-0c2b1a3f4e5d";
const ctx = {} as Ctx;

function envelopeFor(documentNames: string[]) {
  const createdAt = new Date("2026-12-01T03:00:00Z");
  return {
    title: CODE,
    displayTitle: readableEnvelopeTitle({ title: CODE, documentNames, companyName: null, createdAt }),
    status: "DECLINED",
    companyName: null,
    recipients: [{ name: "Ravi Menon", declinedAt: createdAt, declineReason: "Wrong date" }],
  };
}

describe("buildDeclinedPayload", () => {
  beforeEach(() => {
    state.envelope = null;
  });

  it("names a code-titled envelope by its document with the ID number masked, so every text passes the Score check", async () => {
    state.envelope = envelopeFor(["NRIC S1234567A.pdf"]);
    const payload = await buildDeclinedPayload(ctx, "env1");
    const texts = [payload.ref, payload.title, payload.link ?? "", ...(payload.details ?? [])];
    expect(texts.join(" ")).toContain("NRIC S••••567A");
    expect(texts.join(" ")).not.toContain("1234567");
    for (const text of texts) expect(() => assertNoSensitiveText(text)).not.toThrow();
  });

  it("never sends the stored code title", async () => {
    state.envelope = envelopeFor(["Loan agreement.pdf"]);
    const payload = await buildDeclinedPayload(ctx, "env1");
    expect(payload.details?.[0]).toBe("Envelope: Loan agreement");
    expect(JSON.stringify(payload)).not.toContain(CODE);
  });
});
