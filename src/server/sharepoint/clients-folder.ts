import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import { findChildItem } from "@/lib/sharepoint/find-child-item";
import type { OpenSharePoint } from "./open-sharepoint";

// The clients folder of the library (the connector's "clients folder" setting, read one folder at a time), or null when it is not there yet.
export async function findClientsFolder(access: OpenSharePoint): Promise<DriveItem | null> {
  let folder: DriveItem | null = null;
  for (const name of access.clientsFolder) {
    const found: DriveItem | null = await findChildItem(access, folder?.id ?? "root", name);
    if (!found?.folder) return null;
    folder = found;
  }
  return folder;
}
