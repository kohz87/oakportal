import { MAX_PATH_LENGTH, MAX_SEGMENT_LENGTH } from "./sharepoint-constants";

// The longest a file name may be in a folder whose own path has folderPathLength characters (see libraryPathLength): one name is at most
// MAX_SEGMENT_LENGTH, and the whole path (folders, "/" and the name) at most MAX_PATH_LENGTH. When the folder's path is not known (null) only the name
// limit applies; a folder so deep that nothing fits still leaves 40 characters (SharePoint then refuses, and the filing goes to a person).
export function fileNameLimit(folderPathLength: number | null): number {
  if (folderPathLength === null) return MAX_SEGMENT_LENGTH;
  return Math.max(40, Math.min(MAX_SEGMENT_LENGTH, MAX_PATH_LENGTH - folderPathLength - 1));
}
