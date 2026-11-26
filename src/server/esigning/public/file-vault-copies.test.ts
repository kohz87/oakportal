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
  documentCreate.mockReset();
  processingCreate.mockReset();
  let n = 0;
  documentCreate.mockImplementation(async () => ({ id: "doc" + ++n }));
});

describe("fileVaultCopies", () => {
  it("creates a done processing record with the file hash for every filed document", async () => {
    await fileVaultCopies(
      ctx,
      bundle,
      [{ documentId: "d1", name: "Lease signed.pdf", storedFileId: "f1", originalFileName: "Lease.pdf" }],
      { name: "Certificate.pdf", storedFileId: "f2" },
    );
    expect(documentCreate).toHaveBeenCalledTimes(2);
    expect(scoped.$transaction).toHaveBeenCalledTimes(2);
    expect(processingCreate).toHaveBeenNthCalledWith(1, {
      data: expect.objectContaining({ documentId: "doc1", fileHash: "hash-one", pipelineStatus: "EXTRACTION_DONE", uploadSource: "API" }),
    });
    expect(processingCreate).toHaveBeenNthCalledWith(2, {
      data: expect.objectContaining({ documentId: "doc2", fileHash: "hash-two", pipelineStatus: "EXTRACTION_DONE" }),
    });
  });
});
