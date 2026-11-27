import { describe, expect, it } from "vitest";
import { readTarEntries } from "../tar/read-tar-entries";
import { buildTarArchive } from "../tar/build-tar-archive";
import { parseNdjsonRows } from "./parse-ndjson-rows";

const encode = (text: string) => new TextEncoder().encode(text);

describe("parseNdjsonRows", () => {
  it("reads one object per line, skipping blank lines and a missing final newline", () => {
    const rows = parseNdjsonRows(encode('{"id":"a","name":"Kopi Lane Holdings"}\n\n{"id":"b","name":"Mei Ling Tan é"}\r\n{"id":"c"}'));
    expect(rows.map((row) => row.id)).toEqual(["a", "b", "c"]);
    expect(rows[1]!.name).toBe("Mei Ling Tan é");
  });

  it("refuses a line that is not an object", () => {
    expect(() => parseNdjsonRows(encode('{"id":"a"}\n[1]\n'))).toThrow("Backup data is damaged.");
    expect(() => parseNdjsonRows(encode("{broken"))).toThrow("Backup data is damaged.");
  });
});

describe("readTarEntries", () => {
  it("returns views into the archive, not copies", () => {
    const tar = buildTarArchive([{ name: "a.txt", bytes: encode("hello"), mtimeSeconds: 1 }]);
    const [entry] = readTarEntries(tar);
    expect(entry!.bytes.buffer).toBe(tar.buffer);
    expect(new TextDecoder().decode(entry!.bytes)).toBe("hello");
  });
});
