import { makeStagingDir } from "./make-staging-dir";
import { removeStagingDir } from "./remove-staging-dir";
import { decryptAndSplit } from "./decrypt-and-split";
import { readArchiveFrame } from "./read-archive-frame";
import { toBackupError } from "./to-backup-error";

export interface ExtractedArchive {
  stagingDir: string;
  names: string[];
}

// Extracts the whole archive into a fresh staging folder. Nothing in it is trusted until this resolves (the tag is checked
// at the end of the stream); on any failure the folder is removed and the error is thrown.
export async function extractArchive(
  filePath: string,
  password: string,
  stagingRoot: string,
  maxBytes: number,
): Promise<ExtractedArchive> {
  const frame = await readArchiveFrame(filePath);
  const stagingDir = await makeStagingDir(stagingRoot);
  try {
    const names = await decryptAndSplit(filePath, password, frame, stagingDir, maxBytes);
    return { stagingDir, names };
  } catch (error) {
    await removeStagingDir(stagingDir);
    throw toBackupError(error);
  }
}
