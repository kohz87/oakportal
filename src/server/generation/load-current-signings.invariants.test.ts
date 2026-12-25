import fc from "fast-check";
import { describe, expect, it, vi } from "vitest";
import { loadCurrentSignings } from "./load-current-signings";

// The tables, as the reader asks for them.
const tables = vi.hoisted(() => ({ added: [] as unknown[], envelopes: [] as unknown[], documents: [] as unknown[], files: [] as unknown[] }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    esigningEnvelopeDocument: { findMany: async () => tables.added },
    esigningEnvelope: { findMany: async () => tables.envelopes },
    generatedDocument: { findMany: async () => tables.documents },
    storedFile: { findMany: async () => tables.files },
  }),
}));

const at = (day: number) => new Date(Date.UTC(2026, 0, day));
// One envelope that held the document: the day it joined, how many days later all had signed, and the text it was signed with.
const signing = fc.record({ joined: fc.integer({ min: 1, max: 20 }), took: fc.integer({ min: 0, max: 20 }), text: fc.constantFrom("a", "b") });

describe("which signing counts for the text a document has now", () => {
  it("is the newest one of this text or of after the unlock, and never one that was over before the unlock", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(signing, { maxLength: 6 }), fc.option(fc.integer({ min: 1, max: 40 })), fc.constantFrom("a", "b"), async (signings, unlock, textNow) => {
        tables.added = signings.map(({ joined, text }, i) => ({ generatedDocumentId: "doc", createdAt: at(joined), envelopeId: "e" + i, originalHash: text }));
        tables.envelopes = signings.map(({ joined, took }, i) => ({ id: "e" + i, completedAt: at(joined + took), currentArtifactVersion: 1 }));
        tables.documents = [{ id: "doc", pdfFileId: "f" }];
        tables.files = [{ id: "f", sha256: textNow }];
        const found = (await loadCurrentSignings({} as never, [{ id: "doc", unfinalizedAt: unlock === null ? null : at(unlock) }])).get("doc");
        const counts = signings.map(({ joined, took, text }) => ({ done: joined + took, counts: unlock === null || joined > unlock || (joined + took > unlock && text === textNow) })).filter((one) => one.counts);
        expect(found?.completedAt ?? null).toEqual(counts.length === 0 ? null : at(Math.max(...counts.map((one) => one.done))));
        if (found && unlock !== null) expect(found.completedAt! > at(unlock)).toBe(true);
      }),
    );
  });
});
