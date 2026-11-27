import { db } from "@/lib/db/client";

// Called by whoever has just taken the install-wide import lock: no restore can be running then, so any marker left on a
// workspace belongs to a restore that crashed. Returns how many were cleared.
export async function clearStaleRestoreMarkers(): Promise<number> {
  const result = await db.workspace.updateMany({ where: { restoringSince: { not: null } }, data: { restoringSince: null } });
  return result.count;
}
