import { lstat, mkdir, open, readFile, rename, rm, stat, writeFile, type FileHandle } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { assertSafeKey } from "./assert-safe-key";
import { partKey } from "./part-key";
import type { NewStoredFile, StorageProvider } from "./types";

// Stores files under a folder on this machine. Root is STORAGE_PATH (default ./storage).
export class LocalDiskProvider implements StorageProvider {
  readonly id = "local";
  private readonly root: string;

  constructor(root?: string) {
    this.root = resolve(root || process.env.STORAGE_PATH || "./storage");
  }

  async put(key: string, bytes: Uint8Array): Promise<void> {
    const full = this.pathFor(key);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, bytes);
  }

  async putNew(key: string, bytes: Uint8Array): Promise<boolean> {
    const full = this.pathFor(key);
    await mkdir(dirname(full), { recursive: true });
    let handle;
    try {
      handle = await open(full, "wx");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw err;
    }
    // This call created the file, so it may remove it again: a write that fails part way must not leave a short file behind.
    try {
      await handle.writeFile(bytes);
    } catch (err) {
      await handle.close().catch(() => undefined);
      await rm(full, { force: true });
      throw err;
    }
    await handle.close();
    return true;
  }

  async get(key: string): Promise<Uint8Array> {
    return readFile(this.pathFor(key));
  }

  async openRead(key: string): Promise<FileHandle> {
    return open(this.pathFor(key), "r");
  }

  async startFile(key: string): Promise<NewStoredFile> {
    const full = this.pathFor(key);
    const path = this.pathFor(partKey(key));
    await mkdir(dirname(full), { recursive: true });
    return {
      path,
      commit: async () => {
        // lstat, so a dangling link counts as something there. Keys carry a new id, so nobody else writes this one meanwhile.
        const taken = await lstat(full).then(() => true, (err: NodeJS.ErrnoException) => (err.code === "ENOENT" ? false : Promise.reject(err)));
        if (taken) await rm(path, { force: true });
        else await rename(path, full);
        return !taken;
      },
      replace: () => rename(path, full),
      discard: () => rm(path, { force: true }),
    };
  }

  async remove(key: string): Promise<void> {
    await rm(this.pathFor(key), { force: true });
  }

  async exists(key: string): Promise<boolean> {
    try {
      await stat(this.pathFor(key));
      return true;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw err;
    }
  }

  private pathFor(key: string): string {
    assertSafeKey(key);
    const full = resolve(this.root, key);
    if (!full.startsWith(this.root + sep)) throw new Error("Storage key is not allowed.");
    return full;
  }
}
