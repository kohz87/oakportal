import { randomBytes } from "node:crypto";
import { mkdtemp, open, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import fc from "fast-check";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bytesFrom } from "../../../tests/helpers/old-backup/bytes-from";
import { gunzipBytes } from "../../../tests/helpers/old-backup/gunzip-bytes";
import { piecesOf } from "../../../tests/helpers/old-backup/pieces-of";
import { readTarEntries } from "../../../tests/helpers/old-backup/read-tar-entries";
import { withFileHandle } from "../../../tests/helpers/old-backup/with-file-handle";
import { gunzipStream } from "./gunzip-stream";
import { createLockSeal } from "./lock/create-lock-seal";
import { SALT_BYTES } from "./lock/lock-constants";
import { openLockedStream } from "./lock/open-locked-stream";
import { openArchiveWriter } from "./open-archive-writer";
import { readTarStream } from "./tar/read-tar-stream";

const KEK = randomBytes(32);
const KDF = { logN: 14, r: 8, p: 1 };
const entries = fc.array(fc.record({ name: fc.stringMatching(/^[a-z]{1,20}$/), bytes: fc.uint8Array({ maxLength: 3000 }) }), { maxLength: 6 });
let dir: string;

async function write(list: { name: string; bytes: Uint8Array }[], isLocked: boolean, pieceSize: number): Promise<Buffer> {
  const path = join(dir, "backup");
  const writer = openArchiveWriter(path, { seal: isLocked ? createLockSeal(KEK, randomBytes(SALT_BYTES), KDF) : null, createdAt: new Date() });
  for (const { name, bytes } of list) await writer.add(name, bytes.byteLength, piecesOf(bytes, pieceSize));
  await writer.finish();
  return readFile(path);
}

const plainOf = (list: { name: string; bytes: Uint8Array }[]) => list.map(({ name, bytes }) => [name, Buffer.from(bytes).toString("hex")]);

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "oakportal-archive-writer-"));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("the file openArchiveWriter makes", () => {
  it("gives every entry back in order, plain or locked, and the reader of older versions reads it too", async () => {
    await fc.assert(
      fc.asyncProperty(entries, fc.boolean(), fc.integer({ min: 1, max: 4000 }), async (list, isLocked, pieceSize) => {
        await write(list, isLocked, pieceSize);
        const handle = await open(join(dir, "backup"));
        try {
          const read: { name: string; bytes: Uint8Array }[] = [];
          const source = isLocked ? openLockedStream(handle, KEK) : piecesOf(await handle.readFile());
          for await (const entry of readTarStream(gunzipStream(source))) read.push({ name: entry.name, bytes: await bytesFrom(entry.body) });
          expect(plainOf(read)).toEqual(plainOf(list));
          const gzipped = isLocked ? await bytesFrom(openLockedStream(handle, KEK)) : await readFile(join(dir, "backup"));
          expect(plainOf(readTarEntries(gunzipBytes(gzipped)))).toEqual(plainOf(list));
        } finally {
          await handle.close();
        }
      }),
      { numRuns: 60 },
    );
  });

  it("is refused when it is locked and any one byte was changed", async () => {
    await fc.assert(
      fc.asyncProperty(entries, fc.nat(), async (list, at) => {
        const bytes = await write(list, true, 1000);
        bytes[at % bytes.length] ^= 1;
        await expect(withFileHandle(bytes, (handle) => bytesFrom(openLockedStream(handle, KEK)))).rejects.toThrow();
      }),
      { numRuns: 60 },
    );
  });

  it("is not made when an entry is not the size it said", async () => {
    const writer = openArchiveWriter(join(dir, "wrong"), { seal: null, createdAt: new Date() });
    await expect(writer.add("a", 5, piecesOf(new Uint8Array(4)))).rejects.toThrow("not the size it said");
    await writer.abort();
  });
});
