import type { DriveAccess } from "@/lib/sharepoint/drive-access";
import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { findChildItem } from "@/lib/sharepoint/find-child-item";
import { ROOT_FOLDER_NAME } from "@/lib/graph/graph-constants";

// The Clients folder at the top of the library, or null when it is not there yet.
export async function findClientsFolder(access: DriveAccess): Promise<DriveItem | null> {
  const found = await findChildItem(access, "root", ROOT_FOLDER_NAME);
  return found?.folder ? found : null;
}
