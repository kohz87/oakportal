import { ROOT_FOLDER_NAME } from "./graph-constants";
import { sanitizeFolderName } from "./sanitize-folder-name";

// The folder path of one client: Clients/<company>/<subfolders...>, every part sanitised.
export function buildClientFolderPath(companyName: string, subfolders: readonly string[] = []): string[] {
  return [ROOT_FOLDER_NAME, sanitizeFolderName(companyName), ...subfolders.map((name) => sanitizeFolderName(name))];
}
