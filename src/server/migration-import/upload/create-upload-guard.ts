import { createHash } from "node:crypto";
import { Transform, type TransformCallback } from "node:stream";
import { OAKBACKUP_MAGIC, startsWithOakbackupMagic } from "./oakbackup-magic";
import { UploadRefusedError } from "./upload-refused-error";
import { wrongMagicReason } from "./wrong-magic-reason";

export type UploadGuard = {
  transform: Transform;
  digest: () => { sha256: string; sizeBytes: number };
};

// A pass-through stream that counts bytes, hashes them and refuses the body as soon as the first eight bytes are not
// the Oakcloud magic, when it grows past maxBytes, or when it is empty. Nothing is buffered beyond one chunk.
export function createUploadGuard(maxBytes: number): UploadGuard {
  const hash = createHash("sha256");
  let sizeBytes = 0;
  let head = Buffer.alloc(0);
  const transform = new Transform({
    transform(chunk: Buffer, _encoding: BufferEncoding, callback: TransformCallback) {
      sizeBytes += chunk.byteLength;
      if (sizeBytes > maxBytes) return callback(new UploadRefusedError("too-large"));
      if (head.byteLength < OAKBACKUP_MAGIC.byteLength) {
        head = Buffer.concat([head, chunk]).subarray(0, OAKBACKUP_MAGIC.byteLength);
        if (head.byteLength === OAKBACKUP_MAGIC.byteLength && !startsWithOakbackupMagic(head)) {
          return callback(new UploadRefusedError(wrongMagicReason(head)));
        }
      }
      hash.update(chunk);
      callback(null, chunk);
    },
    flush(callback: TransformCallback) {
      if (sizeBytes === 0) return callback(new UploadRefusedError("empty"));
      if (!startsWithOakbackupMagic(head)) return callback(new UploadRefusedError(wrongMagicReason(head)));
      callback();
    },
  });

  return {
    transform,
    digest: () => ({ sha256: hash.digest("hex"), sizeBytes }),
  };
}
