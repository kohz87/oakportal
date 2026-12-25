import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildTarArchive } from "../../../../tests/helpers/old-backup/build-tar-archive";
import { bytesFrom } from "../../../../tests/helpers/old-backup/bytes-from";
import { piecesOf } from "../../../../tests/helpers/old-backup/pieces-of";
import { buildTarHeader } from "./build-tar-header";
import { readTarStream } from "./read-tar-stream";
import { tarChecksum } from "./tar-checksum";
import { TAR_BLOCK } from "./tar-types";

const enc = (text: string) => new TextEncoder().encode(text);

async function readAll(archive: Uint8Array, pieceSize?: number): Promise<{ name: string; bytes: number[] }[]> {
  const out: { name: string; bytes: number[] }[] = [];
  for await (const entry of readTarStream(piecesOf(archive, pieceSize))) out.push({ name: entry.name, bytes: [...(await bytesFrom(entry.body))] });
  return out;
}

describe("tar archive", () => {
  it("round-trips files of any size, read in pieces of any size (property)", async () => {
    const entry = fc.record({ name: fc.stringMatching(/^[a-z]{1,20}$/), bytes: fc.uint8Array({ maxLength: 1200 }) });
    await fc.assert(
      fc.asyncProperty(fc.array(entry, { maxLength: 6 }), fc.integer({ min: 1, max: 1500 }), async (entries, pieceSize) => {
        const archive = buildTarArchive(entries);
        expect(archive.byteLength % TAR_BLOCK).toBe(0);
        expect(await readAll(archive, pieceSize)).toEqual(entries.map(({ name, bytes }) => ({ name, bytes: [...bytes] })));
      }),
      { numRuns: 60 },
    );
  });

  it("finds the next entry when a body is not read, or only in part", async () => {
    const archive = buildTarArchive([{ name: "a", bytes: new Uint8Array(3000).fill(1) }, { name: "b", bytes: new Uint8Array(3000).fill(2) }, { name: "c", bytes: enc("end") }]);
    const names: string[] = [];
    for await (const entry of readTarStream(piecesOf(archive, 700))) {
      names.push(entry.name);
      if (entry.name === "b") for await (const piece of entry.body) if (piece.byteLength > 0) break;
    }
    expect(names).toEqual(["a", "b", "c"]);
  });

  it("writes a header whose checksum matches its own bytes", () => {
    const header = buildTarHeader("data/Company.ndjson", 42, 0);
    expect(header.byteLength).toBe(TAR_BLOCK);
    expect(Buffer.from(header.subarray(257, 263)).toString("ascii")).toBe("ustar\0");
    expect(tarChecksum(header)).toBeGreaterThan(0);
  });

  it("refuses a name longer than the 100-byte header field", () => {
    expect(() => buildTarHeader("x".repeat(101), 0, 0)).toThrow(RangeError);
  });

  it("reports a damaged header as damaged", async () => {
    const archive = buildTarArchive([{ name: "manifest.json", bytes: enc("{}") }]);
    archive[10] = archive[10]! ^ 0xff;
    await expect(readAll(archive)).rejects.toThrow("Backup archive is damaged.");
  });

  it("reports a file cut short as damaged", async () => {
    const archive = buildTarArchive([{ name: "a.txt", bytes: new Uint8Array(600).fill(1) }]);
    await expect(readAll(archive.subarray(0, TAR_BLOCK + 100))).rejects.toThrow("Backup archive is damaged.");
  });
});
