import { driveItemSchema, type DriveItem } from "./drive-item-schema";
import { GraphError } from "./graph-error";

// Checks a driveItem response. Anything else is a Graph error, not a crash.
export function parseDriveItem(json: unknown): DriveItem {
  const parsed = driveItemSchema.safeParse(json);
  if (!parsed.success) throw new GraphError(502, "Unexpected item response from Microsoft Graph.");
  return parsed.data;
}
