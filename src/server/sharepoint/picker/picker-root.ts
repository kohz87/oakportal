import type { DriveItem } from "@/lib/sharepoint/drive-item-types";
import type { OpenSharePoint } from "../open-sharepoint";

// Where a person may look: one folder of the library and everything under it.
export interface PickerRoot {
  access: OpenSharePoint;
  root: DriveItem;
  /** The root folder's own path, lower case and decoded, for the "is it inside" check. */
  rootPath: string;
  /** Where browsing starts: the company's linked folder, or the root itself. */
  start: DriveItem;
}
