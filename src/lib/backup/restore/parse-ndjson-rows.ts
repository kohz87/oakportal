import type { BackupRow } from "./restore-types";

const NEWLINE = 10;
const DAMAGED = "Backup data is damaged.";

// One JSON object per non-empty line, read as the bytes arrive (a line may span pieces), so no text longer than one line is built. A
// line that is not an object means the backup is damaged.
export async function parseNdjsonRows(body: AsyncIterable<Uint8Array>): Promise<BackupRow[]> {
  const rows: BackupRow[] = [];
  const addLine = (bytes: Uint8Array): void => {
    const line = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("utf8");
    if (line.trim() === "") return;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      throw new Error(DAMAGED);
    }
    if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(DAMAGED);
    rows.push(value as BackupRow);
  };
  let started: Uint8Array[] = [];
  for await (const piece of body) {
    let start = 0;
    for (let end = piece.indexOf(NEWLINE); end !== -1; end = piece.indexOf(NEWLINE, start)) {
      const tail = piece.subarray(start, end);
      addLine(started.length === 0 ? tail : Buffer.concat([...started, tail]));
      started = [];
      start = end + 1;
    }
    if (start < piece.byteLength) started.push(piece.subarray(start));
  }
  addLine(Buffer.concat(started));
  return rows;
}
