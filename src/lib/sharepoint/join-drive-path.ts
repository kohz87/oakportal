import { sanitizeFolderName } from "./sanitize-folder-name";

// The full path of a file: its folder segments followed by the sanitised file name.
export function joinDrivePath(folder: readonly string[], fileName: string): string[] {
  return [...folder, sanitizeFolderName(fileName)];
}
