import type { FileHandle } from "node:fs/promises";

// A file being written beside its final place. It appears at its key only on commit, so a crash never leaves half a file there.
export interface NewStoredFile {
  // Where to write the bytes.
  path: string;
  // Puts the finished file at its key. False, and nothing changes, when something is already there.
  commit(): Promise<boolean>;
  // Puts the finished file at its key in place of whatever is there, in one step.
  replace(): Promise<void>;
  discard(): Promise<void>;
}

// Where file bytes live. Keys are relative paths such as "<workspaceId>/2026/11/<id>-name.pdf".
export interface StorageProvider {
  readonly id: string;
  put(key: string, bytes: Uint8Array): Promise<void>;
  // Writes only when nothing is at the key yet (exclusive create). False when something, even a dangling link, is already there.
  putNew(key: string, bytes: Uint8Array): Promise<boolean>;
  get(key: string): Promise<Uint8Array>;
  // For large files: read in pieces from an open handle, and write to a path that becomes the file on commit.
  openRead(key: string): Promise<FileHandle>;
  startFile(key: string): Promise<NewStoredFile>;
  remove(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
