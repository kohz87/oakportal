import { describe, expect, it } from "vitest";
import { loadEnvelopeDocumentList } from "./load-envelope-document-list";

type Row = {
  id: string;
  envelopeId: string;
  fileName: string;
  storedFileId: string | null;
  vaultDocumentId: string | null;
  generatedDocumentId: string | null;
};

// A scoped client whose findMany returns the given rows and counts the calls.
function fakeScoped(rows: Row[]) {
  const calls: unknown[] = [];
  const scoped = {
    esigningEnvelopeDocument: {
      findMany: async (args: unknown) => {
        calls.push(args);
        return rows;
      },
    },
  };
  return { scoped: scoped as never, calls };
}

const none = { vault: false, generation: false };
const stored = (id: string, envelopeId: string, fileName: string): Row => ({
  id,
  envelopeId,
  fileName,
  storedFileId: "f-" + id,
  vaultDocumentId: null,
  generatedDocumentId: null,
});
const vault = (id: string, envelopeId: string): Row => ({
  id,
  envelopeId,
  fileName: "Lease.pdf",
  storedFileId: null,
  vaultDocumentId: "v-" + id,
  generatedDocumentId: null,
});
const generated = (id: string, envelopeId: string): Row => ({
  id,
  envelopeId,
  fileName: "Offer.pdf",
  storedFileId: null,
  vaultDocumentId: null,
  generatedDocumentId: "g-" + id,
});

describe("loadEnvelopeDocumentList", () => {
  it("makes no query when there are no envelopes", async () => {
    const { scoped, calls } = fakeScoped([]);
    expect((await loadEnvelopeDocumentList(scoped, [], none)).size).toBe(0);
    expect(calls).toHaveLength(0);
  });

  it("reads all the envelopes in one query and keeps their order", async () => {
    const { scoped, calls } = fakeScoped([
      stored("d1", "e1", "A.pdf"),
      stored("d2", "e1", "B.pdf"),
      stored("d3", "e2", "C.pdf"),
    ]);
    const result = await loadEnvelopeDocumentList(scoped, ["e1", "e2"], none);
    expect(calls).toHaveLength(1);
    expect(result.get("e1")?.items.map((item) => item.id)).toEqual([
      "d1",
      "d2",
    ]);
    expect(result.get("e2")?.items.map((item) => item.id)).toEqual(["d3"]);
  });

  it("never blocks a stored file, even without any access", async () => {
    const { scoped } = fakeScoped([stored("d1", "e1", "A.pdf")]);
    const result = await loadEnvelopeDocumentList(scoped, ["e1"], none);
    expect(result.get("e1")?.items[0]?.blocked).toBeNull();
  });

  it("blocks vault and generated documents without their access, and opens them with it", async () => {
    const rows = [vault("d1", "e1"), generated("d2", "e1")];
    const closed = await loadEnvelopeDocumentList(
      fakeScoped(rows).scoped,
      ["e1"],
      none,
    );
    expect(closed.get("e1")?.items.map((item) => item.blocked)).toEqual([
      "Needs access to the vault",
      "Needs access to document generation",
    ]);
    const open = await loadEnvelopeDocumentList(
      fakeScoped(rows).scoped,
      ["e1"],
      { vault: true, generation: true },
    );
    expect(open.get("e1")?.items.map((item) => item.blocked)).toEqual([
      null,
      null,
    ]);
  });

  it("masks the names in the items and keeps the raw names aside, with no file id in an item", async () => {
    const { scoped } = fakeScoped([stored("d1", "e1", "NRIC_S1234567D.pdf")]);
    const entry = (await loadEnvelopeDocumentList(scoped, ["e1"], none)).get(
      "e1",
    )!;
    expect(entry.fileNames).toEqual(["NRIC_S1234567D.pdf"]);
    expect(entry.items[0]?.name).not.toBe("NRIC_S1234567D.pdf");
    expect(entry.items[0]?.name).not.toContain("S1234567D");
    expect(Object.keys(entry.items[0]!).sort()).toEqual([
      "blocked",
      "id",
      "name",
    ]);
  });
});
