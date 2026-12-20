import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseCsvStream } from "./parse-csv-stream";

// Makes a byte stream from the chunks, so the parser sees the same splits a network body would give it.
function streamOf(chunks: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

async function parseAll(text: string, chunkSize = text.length || 1): Promise<Record<string, string>[]> {
  const bytes = new TextEncoder().encode(text);
  const chunks: Uint8Array[] = [];
  for (let start = 0; start < bytes.length; start += chunkSize) chunks.push(bytes.slice(start, start + chunkSize));
  const rows: Record<string, string>[] = [];
  for await (const row of parseCsvStream(streamOf(chunks))) rows.push(row);
  return rows;
}

// A test-only writer: every cell is quoted when it has a comma, quote, line break or is empty, and quotes are doubled.
function toCsv(headers: string[], rows: string[][]): string {
  const cell = (value: string) =>
    /[",\r\n]/.test(value) || value === "" ? '"' + value.replace(/"/g, '""') + '"' : value;
  return [headers, ...rows].map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}

const cellChars = fc.constantFrom(",", '"', "\r", "\n", "a", "Z", " ", "é", "😀", "#");
const cell = fc.array(cellChars, { maxLength: 6 }).map((chars) => chars.join(""));
const headerName = fc.stringMatching(/^[a-z_]{1,8}$/);
const table = fc.integer({ min: 2, max: 4 }).chain((width) =>
  fc.tuple(
    fc.uniqueArray(headerName, { minLength: width, maxLength: width }),
    fc.array(fc.array(cell, { minLength: width, maxLength: width }), { maxLength: 12 }),
  ),
);

describe("parseCsvStream", () => {
  it("reads a header-keyed table, LF and CRLF alike", async () => {
    const lf = await parseAll("uen,name\n1,ZZ UX TEST A\n2,ZZ UX TEST B\n");
    const crlf = await parseAll("uen,name\r\n1,ZZ UX TEST A\r\n2,ZZ UX TEST B\r\n");
    expect(lf).toEqual([
      { uen: "1", name: "ZZ UX TEST A" },
      { uen: "2", name: "ZZ UX TEST B" },
    ]);
    expect(crlf).toEqual(lf);
  });

  it("handles quoted commas, line breaks and doubled quotes", async () => {
    const rows = await parseAll('name,note\r\n"ZZ UX TEST, Pte","""quoted"""\r\n"two\nlines",x\r\n');
    expect(rows).toEqual([
      { name: "ZZ UX TEST, Pte", note: '"quoted"' },
      { name: "two\nlines", note: "x" },
    ]);
  });

  it("drops a byte order mark and skips blank lines", async () => {
    const rows = await parseAll("\uFEFFuen,name\n\n1,ZZ UX TEST A\n\n");
    expect(rows).toEqual([{ uen: "1", name: "ZZ UX TEST A" }]);
  });

  it("keeps an empty cell and a last row with no line break", async () => {
    const rows = await parseAll("uen,name,status\n1,,ACTIVE");
    expect(rows).toEqual([{ uen: "1", name: "", status: "ACTIVE" }]);
  });

  it("pads a short row with empty values", async () => {
    const rows = await parseAll("uen,name,status\n1,ZZ UX TEST A\n");
    expect(rows).toEqual([{ uen: "1", name: "ZZ UX TEST A", status: "" }]);
  });

  it("fails loudly on a row with more fields than the header", async () => {
    await expect(parseAll("uen,name\n1,ZZ UX TEST, Pte\n")).rejects.toThrow("3 fields, but the header has 2 fields");
  });

  it("fails on a quoted field that never closes", async () => {
    await expect(parseAll('uen,name\n1,"ZZ UX TEST\n')).rejects.toThrow("inside a quoted field");
  });

  it("reads a header-only file as no rows", async () => {
    expect(await parseAll("uen,name\r\n")).toEqual([]);
  });

  // Regression: a consumer that stops early (or throws, as a failed batch write does) must cancel the source stream, not leave the download open.
  it("cancels the source stream when the consumer stops early or throws", async () => {
    let cancelled = 0;
    const source = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("uen,name\n1,A\n2,B\n3,C\n"));
      },
      cancel() {
        cancelled += 1;
      },
    });
    const seen: Record<string, string>[] = [];
    await expect(
      (async () => {
        for await (const row of parseCsvStream(source)) {
          seen.push(row);
          if (seen.length === 2) throw new Error("batch write failed");
        }
      })(),
    ).rejects.toThrow("batch write failed");
    expect(seen).toHaveLength(2);
    expect(cancelled).toBe(1);
  });

  // Property: any table written out, then read back in chunks of any size (down to one byte, which splits multi-byte
  // characters and the CR LF pair and the two quotes of an escape), gives the same table back.
  it("gives the table back for any table and any chunking", async () => {
    await fc.assert(
      fc.asyncProperty(
        table,
        fc.array(fc.integer({ min: 1, max: 9 }), { minLength: 1, maxLength: 8 }),
        async ([headers, rows], sizes) => {
          const text = toCsv(headers, rows);
          const bytes = new TextEncoder().encode(text);
          const chunks: Uint8Array[] = [];
          let offset = 0;
          let index = 0;
          while (offset < bytes.length) {
            const size = sizes[index % sizes.length]!;
            chunks.push(bytes.slice(offset, offset + size));
            offset += size;
            index += 1;
          }
          const parsed: Record<string, string>[] = [];
          for await (const row of parseCsvStream(streamOf(chunks))) parsed.push(row);
          const expected = rows.map((values) => Object.fromEntries(headers.map((name, i) => [name, values[i]!])));
          expect(parsed).toEqual(expected);
        },
      ),
    );
  });
});
