import { afterEach, describe, expect, it, vi } from "vitest";
import { finishEnvelopeCompletion } from "./finish-envelope-completion";

const h = vi.hoisted(() => ({ certificate: vi.fn<(input: unknown) => Promise<Uint8Array>>(async () => new Uint8Array()), mail: vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined) }));

vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: vi.fn() }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "ZZ UX TEST Firm", address: null, uen: null }) }));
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
vi.mock("./make-documents-with-certificate", () => ({ makeDocumentsWithCertificate: async () => [] }));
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

  it("links the completion mail to the public site when both addresses are set", async () => {
    vi.stubEnv("APP_PUBLIC_URL", "https://sign.example.test");
    vi.stubEnv("APP_URL", "http://staff.example.test:3100");
    expect(await run()).toBe("done");
    expect(h.mail.mock.calls[0][3]).toBe("https://sign.example.test");
  });

  it("heads the certificate with the firm's name", async () => {
    expect(await run()).toBe("done");
    expect(h.certificate.mock.calls[0][0]).toMatchObject({ firmName: "ZZ UX TEST Firm" });
  });

});

describe("finishEnvelopeCompletion and the completion mails", () => {
  it("is done before any mail goes when the caller defers them, and mails when the deferred task runs", async () => {
    const later: (() => Promise<void>)[] = [];
    const outcome = await finishEnvelopeCompletion({ workspaceId: "w1" } as never, "e1", {
      defer: async (task) => {
        later.push(task);
      },
    });
    expect(outcome).toBe("done");
    expect(h.mail).not.toHaveBeenCalled();
    expect(later).toHaveLength(1);
    await later[0]!();
    expect(h.mail).toHaveBeenCalledTimes(1);
  });
});
