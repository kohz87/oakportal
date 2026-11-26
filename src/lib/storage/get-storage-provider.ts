import { LocalDiskProvider } from "./local-disk-provider";
import type { StorageProvider } from "./types";

// The storage backend for new files. Only local disk exists today.
// S3, OneDrive and Google Drive plug in here behind the StorageProvider interface,
// chosen by a Connector of type STORAGE once those connectors are built.
export function getStorageProvider(): StorageProvider {
  return new LocalDiskProvider();
}
