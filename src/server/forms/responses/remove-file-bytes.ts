import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";

// Removes one stored file's bytes from the provider that holds them. True when the bytes are gone (removed now, or already missing). False
// when the file is on another provider or the removal fails; a failure is logged with its context, never with the storage key.
export async function removeFileBytes(file: { provider: string; storageKey: string }): Promise<boolean> {
  try {
    const provider = getStorageProvider();
    if (file.provider !== provider.id) return false;
    if (!(await provider.exists(file.storageKey))) return true;
    await provider.remove(file.storageKey);
    return true;
  } catch (err) {
    logUnexpectedError("Removing a form response file failed", err);
    return false;
  }
}
