import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { deriveKeyEncryptionKey } from "@/lib/backup/lock/derive-key-encryption-key";
import { sealLockedBackup } from "../helpers/old-backup/seal-locked-backup";
import { gzipBytes } from "../helpers/old-backup/gzip-bytes";

// Runs the offline tool as a person would: a separate process, no database, no ENCRYPTION_KEY, password on stdin.
const TIMEOUT = 90_000;
const PASSWORD = "Oakportal offline test password";
const TOOL = join(process.cwd(), "scripts", "backup", "decrypt-backup.ts");
const TSX = join(process.cwd(), "node_modules", ".bin", "tsx");
const FAST = { logN: 14, r: 8, p: 1 };
const GZ = gzipBytes(new TextEncoder().encode("offline tool payload for Harbourline Logistics"));
let dir: string;
let lockedPath: string;

function runTool(args: string[], stdin: string): Promise<{ code: number | null; stderr: string }> {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.ENCRYPTION_KEY;
  delete env.DATABASE_URL;
  delete env.TEST_DATABASE_URL;
  return new Promise((resolve, reject) => {
    const child = spawn(TSX, [TOOL, ...args], { env, stdio: ["pipe", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString()));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stderr }));
    child.stdin.end(stdin);
  });
}

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "oakportal-offline-"));
  const lockSalt = randomBytes(16);
  const kek = await deriveKeyEncryptionKey(PASSWORD, lockSalt, FAST);
  lockedPath = join(dir, "locked.oakbackup");
  await writeFile(lockedPath, sealLockedBackup(GZ, kek, lockSalt, FAST));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("offline decrypt tool", () => {
  it("opens a locked backup with the password on stdin", async () => {
    const out = join(dir, "opened-1.tar.gz");
    const result = await runTool([lockedPath, out], PASSWORD + "\n");
    expect(result.code).toBe(0);
    expect(Buffer.from(await readFile(out))).toEqual(Buffer.from(GZ));
    expect((await stat(out)).mode & 0o777).toBe(0o600);
  }, TIMEOUT);

  it("a wrong password fails and writes nothing", async () => {
    const out = join(dir, "opened-2.tar.gz");
    const result = await runTool([lockedPath, out], "not the password at all\n");
    expect(result.code).not.toBe(0);
    await expect(stat(out)).rejects.toThrow();
  }, TIMEOUT);

  it("refuses a password given as an argument", async () => {
    const out = join(dir, "opened-3.tar.gz");
    const result = await runTool(["--password=" + PASSWORD, lockedPath, out], "");
    expect(result.code).not.toBe(0);
    await expect(stat(out)).rejects.toThrow();
  }, TIMEOUT);

  it("refuses a file that is not locked, and never overwrites an existing output", async () => {
    const plainPath = join(dir, "plain.tar.gz");
    await writeFile(plainPath, GZ);
    const plainOut = join(dir, "plain-out.tar.gz");
    expect((await runTool([plainPath, plainOut], PASSWORD + "\n")).code).not.toBe(0);
    const existing = join(dir, "existing.tar.gz");
    await writeFile(existing, "keep me");
    expect((await runTool([lockedPath, existing], PASSWORD + "\n")).code).not.toBe(0);
    expect((await readFile(existing)).toString()).toBe("keep me");
  }, TIMEOUT);
});
