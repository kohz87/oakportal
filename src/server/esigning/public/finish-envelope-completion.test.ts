import { afterEach, describe, expect, it, vi } from "vitest";
import { finishEnvelopeCompletion } from "./finish-envelope-completion";

const h = vi.hoisted(() => ({ certificate: vi.fn<(input: unknown) => Promise<Uint8Array>>(async () => new Uint8Array()), mail: vi.fn<(...args: unknown[]) => Promise<{ planned: number; sent: number; maybe: number }>>(async () => ({ planned: 1, sent: 1, maybe: 0 })), record: vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined) }));

vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: vi.fn() }));
vi.mock("./claim-completion-run", () => ({ claimCompletionRun: async () => "claim" }));
vi.mock("./load-completion-bundle", () => ({
  loadCompletionBundle: async () => ({
    envelope: { certificateId: "OAK-TEST-0001", completedAt: new Date(), title: "Sample", deliveryMethod: "EMAIL" },
    companyName: null,
    documents: [],
    recipients: [],
    events: [],
  }),
}));
vi.mock("./next-artifact-version", () => ({ nextArtifactVersion: async () => 1 }));
vi.mock("./build-certificate-pdf", () => ({ buildCertificatePdf: h.certificate }));
vi.mock("./store-issued-artifact", () => ({ storeIssuedArtifact: async () => ({ sha256: "s", storedFileId: "f", artifact: { id: "a" } }) }));
vi.mock("./file-vault-copies", () => ({ fileVaultCopies: async () => undefined }));
vi.mock("./stamp-envelope-document", () => ({ stampEnvelopeDocument: vi.fn() }));
vi.mock("./mark-completion-failed", () => ({ markCompletionFailed: vi.fn() }));
vi.mock("./notify-completion", () => ({ notifyCompletion: h.mail }));
vi.mock("../record-mail-outcome", () => ({ recordMailOutcome: h.record }));
vi.mock("@/server/sharepoint/filing/plan-signed-copy-filings", () => ({ planSignedCopyFilings: async () => [] }));
vi.mock("@/server/agreements/on-envelope-completed", () => ({ onEnvelopeCompleted: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

const run = () => finishEnvelopeCompletion({ workspaceId: "w1" } as never, "e1");

describe("finishEnvelopeCompletion verification address", () => {
  it("puts the full verification page address on the certificate when the public address is set", async () => {
    vi.stubEnv("APP_PUBLIC_URL", "https://sign.example.test/");
    expect(await run()).toBe("done");
    expect(h.certificate.mock.calls[0][0]).toMatchObject({ verifyUrl: "https://sign.example.test/verify/OAK-TEST-0001" });
    expect(h.mail.mock.calls[0][3]).toBe("https://sign.example.test");
  });

  it("puts no address when none is configured", async () => {
    vi.stubEnv("APP_PUBLIC_URL", "");
    vi.stubEnv("APP_URL", "");
    expect(await run()).toBe("done");
    expect(h.certificate.mock.calls[0][0]).toMatchObject({ verifyUrl: null });
    expect(h.mail.mock.calls[0][3]).toBeNull();
  });

  it("does not print the staff address when only that one is configured", async () => {
    vi.stubEnv("APP_PUBLIC_URL", "");
    vi.stubEnv("APP_URL", "http://staff.example.test:3100");
    expect(await run()).toBe("done");
    expect(h.certificate.mock.calls[0][0]).toMatchObject({ verifyUrl: null });
    expect(h.mail.mock.calls[0][3]).toBe("http://staff.example.test:3100");
  });
});

describe("finishEnvelopeCompletion when no download links can be made", () => {
  const noAddress = () => {
    vi.stubEnv("APP_PUBLIC_URL", "");
    vi.stubEnv("APP_URL", "");
  };

  it.each([
    ["all three left", { sent: 3, maybe: 0 }, ["sent"]],
    ["none left", { sent: 0, maybe: 0 }, ["failed"]],
    ["only may have left", { sent: 0, maybe: 3 }, ["maybe"]],
    ["one left and two did not", { sent: 1, maybe: 0 }, ["sent", "failed"]],
    ["one of each", { sent: 1, maybe: 1 }, ["sent", "maybe", "failed"]],
  ])("tells staff what became of three planned mails: %s", async (_name, counts, results) => {
    noAddress();
    h.mail.mockResolvedValueOnce({ planned: 3, ...counts });
    await run();
    expect(h.record.mock.calls.map((call) => call[1])).toEqual(results.map((result) => ({ envelopeId: "e1", mail: "completion-no-links", result })));
  });

  it("records nothing when nobody was to be mailed", async () => {
    noAddress();
    h.mail.mockResolvedValueOnce({ planned: 0, sent: 0, maybe: 0 });
    await run();
    expect(h.record).not.toHaveBeenCalled();
  });

  it("records nothing when there is a public address", async () => {
    vi.stubEnv("APP_PUBLIC_URL", "https://sign.example.test");
    await run();
    expect(h.record).not.toHaveBeenCalled();
  });
});
