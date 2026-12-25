import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { deriveKeyEncryptionKey } from "./derive-key-encryption-key";
import { hashBackupPassword } from "./hash-backup-password";
import { isLockedBackup } from "./is-locked-backup";
import { bytesFrom } from "../../../../tests/helpers/old-backup/bytes-from";
import { openLockedBytes } from "../../../../tests/helpers/old-backup/open-locked-bytes";
import { sealLockedBackup } from "../../../../tests/helpers/old-backup/seal-locked-backup";
import { withFileHandle } from "../../../../tests/helpers/old-backup/with-file-handle";
import { openLockedStream } from "./open-locked-stream";
import { parseLockHeader } from "./parse-lock-header";
import { verifyBackupPassword } from "./verify-backup-password";
import { unwrapKeyEncryptionKey } from "./unwrap-key-encryption-key";
import { wrapKeyEncryptionKey } from "./wrap-key-encryption-key";
import { BackupLockError } from "./lock-errors";
import { HEADER_BYTES, SALT_BYTES, TAG_BYTES } from "./lock-constants";

// A small scrypt cost keeps the test quick. The header records it, so the open path reads the same settings.
const FAST = { logN: 14, r: 8, p: 1 };
const PASSWORD = "correct horse battery staple";
const PLAIN = new TextEncoder().encode("Kopi Lane Holdings backup payload, stand-in for gzip bytes");

async function sealed(password = PASSWORD) {
  const lockSalt = randomBytes(SALT_BYTES);
  const kek = await deriveKeyEncryptionKey(password, lockSalt, FAST);
  return { kek, bytes: sealLockedBackup(PLAIN, kek, lockSalt, FAST) };
}

const openWithKey = (bytes: Uint8Array, kek: Buffer) => withFileHandle(bytes, (handle) => bytesFrom(openLockedStream(handle, kek)));

function flip(bytes: Uint8Array, index: number): Uint8Array {
  const copy = new Uint8Array(bytes);
  copy[index] ^= 0x01;
  return copy;
}

beforeAll(() => {
  process.env.ENCRYPTION_KEY = randomBytes(32).toString("hex");
});

describe("locked backup file", () => {
  it("round trip: the password alone opens what was sealed", async () => {
    const { kek, bytes } = await sealed();
    expect(isLockedBackup(bytes)).toBe(true);
    expect(Buffer.from(await openLockedBytes(bytes, PASSWORD))).toEqual(Buffer.from(PLAIN));
    expect(Buffer.from(await openWithKey(bytes, kek))).toEqual(Buffer.from(PLAIN));
  });

  it("a wrong password is refused", async () => {
    const { bytes } = await sealed();
    await expect(openLockedBytes(bytes, "not the password at all")).rejects.toThrow(BackupLockError);
  });

  it("every fresh seal has its own salts and nonce", async () => {
    const lockSalt = randomBytes(SALT_BYTES);
    const kek = await deriveKeyEncryptionKey(PASSWORD, lockSalt, FAST);
    const first = sealLockedBackup(PLAIN, kek, lockSalt, FAST);
    const second = sealLockedBackup(PLAIN, kek, lockSalt, FAST);
    expect(Buffer.from(first).equals(Buffer.from(second))).toBe(false);
    expect(parseLockHeader(first).fileSalt.equals(parseLockHeader(second).fileSalt)).toBe(false);
  });

  it("a changed ciphertext byte fails the GCM tag", async () => {
    const { kek, bytes } = await sealed();
    await expect(openWithKey(flip(bytes, bytes.length - 1), kek)).rejects.toThrow(BackupLockError);
  });

  it("a changed tag byte fails", async () => {
    const { kek, bytes } = await sealed();
    await expect(openWithKey(flip(bytes, HEADER_BYTES), kek)).rejects.toThrow(BackupLockError);
  });

  it("a changed header byte fails, because the header is the additional data", async () => {
    const { kek, bytes } = await sealed();
    await expect(openWithKey(flip(bytes, HEADER_BYTES - 1), kek)).rejects.toThrow(BackupLockError);
    await expect(openWithKey(flip(bytes, 30), kek)).rejects.toThrow(BackupLockError);
  });

  it("out-of-range scrypt settings are refused before any key is derived", async () => {
    const { bytes } = await sealed();
    const bad = new Uint8Array(bytes);
    bad[10] = 40;
    expect(() => parseLockHeader(bad)).toThrow(BackupLockError);
    await expect(openLockedBytes(bad, PASSWORD)).rejects.toThrow(BackupLockError);
  });

  it("an ordinary gzip file is not a locked backup", () => {
    const gzipLike = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(isLockedBackup(gzipLike)).toBe(false);
    expect(() => parseLockHeader(gzipLike)).toThrow(BackupLockError);
    expect(TAG_BYTES).toBe(16);
  });
});

describe("password verifier and key wrapping", () => {
  it("stores an Argon2id verifier that checks the typed password, not the password", async () => {
    const verifier = await hashBackupPassword(PASSWORD);
    expect(verifier.startsWith("$argon2id$")).toBe(true);
    expect(verifier.includes(PASSWORD)).toBe(false);
    expect(await verifyBackupPassword(PASSWORD, verifier)).toBe(true);
    expect(await verifyBackupPassword("wrong password for the lock", verifier)).toBe(false);
    expect(await verifyBackupPassword(PASSWORD, "not-a-hash")).toBe(false);
  });

  it("the sealed key-encryption key opens again, and a damaged one is refused", async () => {
    const kek = randomBytes(32);
    const wrapped = wrapKeyEncryptionKey(kek);
    expect(wrapped.startsWith("v1:")).toBe(true);
    expect(unwrapKeyEncryptionKey(wrapped).equals(kek)).toBe(true);
    expect(() => unwrapKeyEncryptionKey(flip(Buffer.from(wrapped), 5).toString())).toThrow();
  });
});
