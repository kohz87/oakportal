import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { piecesOf } from "../../../../tests/helpers/old-backup/pieces-of";
import { encodeNdjson } from "../encode-ndjson";
import { parseNdjsonRows } from "./parse-ndjson-rows";

const encode = (text: string, size?: number) => piecesOf(new TextEncoder().encode(text), size);

describe("parseNdjsonRows", () => {
  it("reads one object per line, skipping blank lines and a missing final newline", async () => {
    const rows = await parseNdjsonRows(encode('{"id":"a","name":"Kopi Lane Holdings"}\n\n{"id":"b","name":"Mei Ling Tan é"}\r\n{"id":"c"}'));
    expect(rows.map((row) => row.id)).toEqual(["a", "b", "c"]);
    expect(rows[1]!.name).toBe("Mei Ling Tan é");
  });

  it("refuses a line that is not an object", async () => {
    await expect(parseNdjsonRows(encode('{"id":"a"}\n[1]\n'))).rejects.toThrow("Backup data is damaged.");
    await expect(parseNdjsonRows(encode("{broken"))).rejects.toThrow("Backup data is damaged.");
  });

  it("gives back every row whatever the size of the pieces (property)", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(fc.record({ id: fc.string(), note: fc.string({ unit: "binary" }) }), { maxLength: 12 }), fc.integer({ min: 1, max: 40 }), async (rows, size) => {
        expect(await parseNdjsonRows(piecesOf(encodeNdjson(rows), size))).toEqual(rows.map((row) => JSON.parse(JSON.stringify(row))));
      }),
    );
  });
});
