import { PDFDocument, PageSizes } from "pdf-lib";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { IssuedForMail } from "./completion-files";
import { makeDocumentsWithCertificate } from "./make-documents-with-certificate";

const h = vi.hoisted(() => ({
  read: vi.fn<(ctx: unknown, id: string) => Promise<{ file: { mimeType: string }; bytes: Uint8Array }>>(),
  store: vi.fn<(ctx: unknown, input: { documentId: string; kind: string; version: number; name: string; bytes: Uint8Array }) => Promise<unknown>>(),
  log: vi.fn(),
  calls: [] as string[],
}));
vi.mock("@/lib/storage/read-file", () => ({ readStoredFile: h.read }));
vi.mock("./store-issued-artifact", () => ({ storeIssuedArtifact: h.store }));
vi.mock("@/lib/log/log-unexpected-error", () => ({ logUnexpectedError: h.log }));

const ctx = {} as Ctx;

async function pdfBytes(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 300]);
  return doc.save();
}

const ref = (id: string) => ({ artifactId: "a-" + id, storedFileId: "s-" + id, size: 1 });
function input(documents: IssuedForMail["documents"], certificateBytes: Uint8Array) {
  return { envelopeId: "e1", version: 3, documents, certificateBytes };
}
const docs = (): IssuedForMail["documents"] => [
  { documentId: "d1", name: "A (signed).pdf", signed: ref("d1"), combined: null },
  { documentId: "d2", name: "B (signed).pdf", signed: ref("d2"), combined: null },
];

let signedBytes: Record<string, Uint8Array>;
let certificateBytes: Uint8Array;

beforeEach(async () => {
  vi.clearAllMocks();
  h.calls.length = 0;
  signedBytes = { "s-d1": await pdfBytes(1), "s-d2": await pdfBytes(2) };
  certificateBytes = await (async () => {
    const doc = await PDFDocument.create();
    doc.addPage(PageSizes.A4);
    doc.addPage(PageSizes.A4);
    return doc.save();
  })();
  h.read.mockImplementation(async (_ctx, id) => {
    h.calls.push("read:" + id);
    return { file: { mimeType: "application/pdf" }, bytes: signedBytes[id]! };
  });
  h.store.mockImplementation(async (_ctx, stored) => {
    h.calls.push("store:" + stored.documentId);
    return { artifact: { id: "art-" + stored.documentId }, storedFileId: "new-" + stored.documentId, sha256: "x" };
  });
});

describe("makeDocumentsWithCertificate", () => {
  it("stores one combined file per document, named as the signed copy, and returns them", async () => {
    const before = docs();
    const out = await makeDocumentsWithCertificate(ctx, input(before, certificateBytes));
    expect(h.store.mock.calls.map(([, stored]) => [stored.kind, stored.version, stored.name, stored.documentId])).toEqual([
      ["DOCUMENT_WITH_CERTIFICATE", 3, "A (signed).pdf", "d1"],
      ["DOCUMENT_WITH_CERTIFICATE", 3, "B (signed).pdf", "d2"],
    ]);
    expect(h.store.mock.calls[0]![1].bytes.byteLength).toBeGreaterThan(0);
    const pages = await PDFDocument.load(h.store.mock.calls[1]![1].bytes);
    expect(pages.getPageCount()).toBe(2 + 2);
    expect(out.map((doc) => doc.combined)).toEqual([
      { artifactId: "art-d1", storedFileId: "new-d1", size: h.store.mock.calls[0]![1].bytes.byteLength },
      { artifactId: "art-d2", storedFileId: "new-d2", size: h.store.mock.calls[1]![1].bytes.byteLength },
    ]);
    expect(before).toEqual(docs());
  });

  it("leaves a document with unreadable signed bytes without a combined file, and makes the rest", async () => {
    signedBytes["s-d1"] = new TextEncoder().encode("junk");
    const out = await makeDocumentsWithCertificate(ctx, input(docs(), certificateBytes));
    expect(out[0]!.combined).toBeNull();
    expect(out[1]!.combined).not.toBeNull();
    expect(h.log).toHaveBeenCalledTimes(1);
    expect(h.log.mock.calls[0]![0]).toBe("Could not make the signed files with the certificate");
  });

  it("does not throw when storing fails: that document keeps no combined file", async () => {
    h.store.mockRejectedValueOnce(new Error("disk full"));
    const out = await makeDocumentsWithCertificate(ctx, input(docs(), certificateBytes));
    expect(out.map((doc) => doc.combined === null)).toEqual([true, false]);
    expect(h.log).toHaveBeenCalledTimes(1);
  });

  it("reads and stores one document at a time", async () => {
    await makeDocumentsWithCertificate(ctx, input(docs(), certificateBytes));
    expect(h.calls).toEqual(["read:s-d1", "store:d1", "read:s-d2", "store:d2"]);
  });

  it("returns the documents unchanged when the certificate cannot be read", async () => {
    const out = await makeDocumentsWithCertificate(ctx, input(docs(), new TextEncoder().encode("junk")));
    expect(out).toEqual(docs());
    expect(h.read).not.toHaveBeenCalled();
    expect(h.log).toHaveBeenCalledTimes(1);
  });
});
