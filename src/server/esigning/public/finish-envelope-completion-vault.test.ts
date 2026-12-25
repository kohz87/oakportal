import { afterEach, describe, expect, it, vi } from "vitest";
import { finishEnvelopeCompletion } from "./finish-envelope-completion";

const h = vi.hoisted(() => ({
  filed: vi.fn<(...args: unknown[]) => Promise<void>>(async () => undefined),
  combinedFor: new Set<string>(),
}));

vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: vi.fn() }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => null }));
vi.mock("./claim-completion-run", () => ({ claimCompletionRun: async () => "claim" }));
vi.mock("./load-completion-bundle", () => ({
  loadCompletionBundle: async () => ({
    envelope: { certificateId: "OAK-TEST-0001", completedAt: new Date(), title: "ZZ UX TEST", deliveryMethod: "EMAIL" },
    companyName: null,
    documents: [
      { id: "zzDocA", fileName: "ZZ UX TEST A.pdf", originalHash: "h", sourceKind: "UPLOAD" },
      { id: "zzDocB", fileName: "ZZ UX TEST B.pdf", originalHash: "h", sourceKind: "UPLOAD" },
    ],
    recipients: [],
    fieldDefinitions: [],
    values: [],
    events: [],
  }),
}));
vi.mock("./next-artifact-version", () => ({ nextArtifactVersion: async () => 1 }));
vi.mock("./build-certificate-pdf", () => ({ buildCertificatePdf: async () => new Uint8Array() }));
vi.mock("./stamp-envelope-document", () => ({ stampEnvelopeDocument: async () => ({ bytes: new Uint8Array(3) }) }));
vi.mock("./store-issued-artifact", () => ({
  storeIssuedArtifact: async (_ctx: unknown, input: { kind: string; documentId: string | null }) => ({
    sha256: "s",
    storedFileId: "file-" + input.kind + "-" + (input.documentId ?? "none"),
    artifact: { id: "artifact-" + input.kind },
  }),
}));
vi.mock("./make-documents-with-certificate", () => ({
  makeDocumentsWithCertificate: async (_ctx: unknown, input: { documents: { documentId: string }[] }) =>
    input.documents.map((doc) => ({
      ...doc,
      combined: h.combinedFor.has(doc.documentId) ? { artifactId: "c", storedFileId: "file-COMBINED-" + doc.documentId, size: 5 } : null,
    })),
}));
vi.mock("./file-vault-copies", () => ({ fileVaultCopies: h.filed }));
vi.mock("./mark-completion-failed", () => ({ markCompletionFailed: vi.fn() }));
vi.mock("./notify-completion", () => ({ notifyCompletion: vi.fn() }));
vi.mock("@/server/sharepoint/filing/plan-signed-copy-filings", () => ({ planSignedCopyFilings: async () => [] }));
vi.mock("@/server/agreements/on-envelope-completed", () => ({ onEnvelopeCompleted: vi.fn() }));
const logged = vi.hoisted(() => ({ log: vi.fn() }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: logged.log }));

afterEach(() => {
  vi.clearAllMocks();
  h.combinedFor.clear();
});

const filedCopies = () => h.filed.mock.calls[0]?.[2] as { documentId: string; storedFileId: string }[];

describe("finishEnvelopeCompletion and the vault copies", () => {
  it("files each document's combined copy, and never the certificate on its own", async () => {
    h.combinedFor.add("zzDocA").add("zzDocB");
    expect(await finishEnvelopeCompletion({ workspaceId: "w1" } as never, "e1")).toBe("done");
    expect(filedCopies().map((copy) => copy.storedFileId)).toEqual(["file-COMBINED-zzDocA", "file-COMBINED-zzDocB"]);
    expect(JSON.stringify(h.filed.mock.calls[0]?.slice(2, 3))).not.toContain("CERTIFICATE");
    expect(typeof h.filed.mock.calls[0]?.[3]).toBe("function");
    expect(h.filed.mock.calls[0]).toHaveLength(4);
  });

  it("files the plain signed copy of a document whose combined file could not be made, so the envelope still completes", async () => {
    h.combinedFor.add("zzDocA");
    expect(await finishEnvelopeCompletion({ workspaceId: "w1" } as never, "e1")).toBe("done");
    expect(filedCopies().map((copy) => copy.storedFileId)).toEqual(["file-COMBINED-zzDocA", "file-SIGNED_DOCUMENT-zzDocB"]);
    // The log names the document by id only: no file name or title.
    const entry = logged.log.mock.calls.find((call) => String(call[0]).includes("without the certificate"));
    expect(entry).toBeDefined();
    const text = String(entry?.[0]) + String((entry?.[1] as Error | undefined)?.message);
    expect(text).toContain("zzDocB");
    expect(text).not.toContain("zzDocA");
    expect(text).not.toContain("ZZ UX TEST");
  });
});
