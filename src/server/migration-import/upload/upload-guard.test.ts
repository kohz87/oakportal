import { createHash } from "node:crypto";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { describe, expect, it } from "vitest";
import { createUploadGuard } from "./create-upload-guard";
import { UploadRefusedError } from "./upload-refused-error";

async function pass(chunks: string[], maxBytes = 1024) {
  const guard = createUploadGuard(maxBytes);
  const sink = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });
  await pipeline(Readable.from(chunks.map((text) => Buffer.from(text))), guard.transform, sink);
  return guard.digest();
}

describe("createUploadGuard", () => {
  it("accepts a body that starts with the magic and hashes every byte", async () => {
    const digest = await pass(["OAKBAK01", "payload", " more"]);
    expect(digest.sizeBytes).toBe(8 + 7 + 5);
    expect(digest.sha256).toBe(createHash("sha256").update("OAKBAK01payload more").digest("hex"));
  });

  it("accepts the magic when it is split across chunks", async () => {
    const digest = await pass(["OAK", "BAK01rest"]);
    expect(digest.sizeBytes).toBe(12);
  });

  it("refuses a body that does not start with the magic", async () => {
    await expect(pass(["NOTBACKUPFILE"])).rejects.toMatchObject({ reason: "magic" });
  });

  it("names an Oakportal backup, also when its magic is split across chunks", async () => {
    await expect(pass(["OAKBKLK1payload"])).rejects.toMatchObject({ reason: "oakportal-backup" });
    await expect(pass(["OAKB", "KLK1payload"])).rejects.toMatchObject({ reason: "oakportal-backup" });
  });

  it("refuses a body shorter than the magic", async () => {
    await expect(pass(["OAK"])).rejects.toBeInstanceOf(UploadRefusedError);
    await expect(pass(["OAK"])).rejects.toMatchObject({ reason: "magic" });
  });

  it("refuses an empty body", async () => {
    await expect(pass([])).rejects.toMatchObject({ reason: "empty" });
  });

  it("refuses a body that grows past the limit", async () => {
    await expect(pass(["OAKBAK01", "0123456789"], 10)).rejects.toMatchObject({ reason: "too-large" });
  });
});
