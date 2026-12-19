import { beforeEach, describe, expect, it, vi } from "vitest";

const documentCreate = vi.fn();
const processingCreate = vi.fn();
const tx = { document: { create: documentCreate }, processingDocument: { create: processingCreate } };
const scoped = {
  storedFile: { findMany: vi.fn(async () => [{ id: "f1", sha256: "hash-one" }, { id: "f2", sha256: "hash-two" }]) },
  $transaction: vi.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx)),
};

vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => scoped }));

import { fileVaultCopies } from "./file-vault-copies";

const ctx = { workspaceId: "w1", userId: null, roleId: null, actor: "system", channel: "system" } as never;
const bundle = { envelope: { companyId: "kopi-lane" } } as never;

beforeEach(() => {
  scoped.$transaction.mockClear();
  documentCreate.mockReset();
  processingCreate.mockReset();
  let n = 0;
  documentCreate.mockImplementation(async () => ({ id: "doc" + ++n }));
});

describe("fileVaultCopies", () => {
  it("files one document and one processing record per signed copy, and none for the certificate", async () => {
    await fileVaultCopies(ctx, bundle, [{ documentId: "d1", name: "Lease signed.pdf", storedFileId: "f1", originalFileName: "Lease.pdf" }]);
    expect(documentCreate).toHaveBeenCalledTimes(1);
    expect(documentCreate.mock.calls[0]?.[0].data).toEqual(expect.objectContaining({ fileId: "f1", documentType: "E-signed document", fileName: "Lease signed.pdf" }));
    for (const call of documentCreate.mock.calls) expect(call[0].data.documentType).not.toBe("Signing certificate");
    expect(scoped.$transaction).toHaveBeenCalledTimes(1);
    expect(processingCreate).toHaveBeenCalledTimes(1);
    expect(processingCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ documentId: "doc1", fileHash: "hash-one", pipelineStatus: "EXTRACTION_DONE", uploadSource: "API" }),
    });
  });

  it("runs the closing step inside the same transaction, and a failure there fails the whole filing", async () => {
    const closing = vi.fn(async () => {
      throw new Error("run no longer ours");
    });
    await expect(
      fileVaultCopies(ctx, bundle, [], closing),
    ).rejects.toThrow("run no longer ours");
    expect(scoped.$transaction).toHaveBeenCalledTimes(1);
    expect(closing).toHaveBeenCalledWith(tx);
  });
});
