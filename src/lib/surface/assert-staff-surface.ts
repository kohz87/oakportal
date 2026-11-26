import { PermissionError } from "@/lib/errors";
import { currentSurface } from "./current-surface";

// Guards staff-only services and actions. The public process must never run them.
export function assertStaffSurface(): void {
  if (currentSurface() === "public") {
    throw new PermissionError("This action is only available on the staff portal");
  }
}
