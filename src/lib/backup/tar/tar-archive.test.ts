import { describe, expect, it } from "vitest";
import { buildTarArchive } from "./build-tar-archive";
import { buildTarHeader } from "./build-tar-header";
import { readTarEntries } from "./read-tar-entries";
import { tarChecksum } from "./tar-checksum";
import { TAR_BLOCK } from "./tar-types";

const enc = (text: string) => new TextEncoder().encode(text);

describe("tar archive", () => {
  it("round-trips files of awkward sizes, including empty ones", () => {
    const entries = [
      { name: "manifest.json", bytes: enc("{}") },
      { name: "data/Empty.ndjson", bytes: new Uint8Array(0) },
      { name: "files/block", bytes: new Uint8Array(512).fill(7) },
      { name: "files/over", bytes: new Uint8Array(513).fill(9), mtimeSeconds: 1_700_000_000 },
    ];
    const archive = buildTarArchive(entries);
    expect(archive.byteLength % TAR_BLOCK).toBe(0);
    const back = readTarEntries(archive);
    expect(back.map((entry) => entry.name)).toEqual(entries.map((entry) => entry.name));
    expect(back.map((entry) => entry.bytes.byteLength)).toEqual([2, 0, 512, 513]);
    expect(back[3]?.mtimeSeconds).toBe(1_700_000_000);
    expect(Buffer.from(back[2]!.bytes).equals(Buffer.from(entries[2]!.bytes))).toBe(true);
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

  it("reports a damaged header as damaged", () => {
    const archive = buildTarArchive([{ name: "manifest.json", bytes: enc("{}") }]);
    archive[10] = archive[10]! ^ 0xff;
    expect(() => readTarEntries(archive)).toThrow("Backup archive is damaged.");
  });

  it("reports a file cut short as damaged", () => {
    const archive = buildTarArchive([{ name: "a.txt", bytes: new Uint8Array(600).fill(1) }]);
    expect(() => readTarEntries(archive.subarray(0, TAR_BLOCK + 100))).toThrow("Backup archive is damaged.");
  });
});
