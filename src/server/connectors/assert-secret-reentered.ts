import type { ConnectorType } from "@/generated/prisma/client";
import { ValidationError } from "@/lib/errors";
import { destinationChanged } from "./destination-keys";
import { SECRET_KEYS } from "./secret-keys";

export const SECRET_REENTER_MESSAGE = "Enter it again because the server changed";

// A saved secret must not follow a changed destination: when the server moves and a secret was saved, the submitted
// secret has to be typed again, otherwise the saved one would be sent to the new server.
export function assertSecretReentered(
  type: ConnectorType,
  incoming: Record<string, unknown>,
  saved: Record<string, unknown>,
): void {
  if (!destinationChanged(type, incoming, saved)) return;
  const fieldErrors: Record<string, string[]> = {};
  for (const key of SECRET_KEYS[type]) {
    const had = typeof saved[key] === "string" && saved[key] !== "";
    const given = typeof incoming[key] === "string" && incoming[key] !== "";
    if (had && !given) fieldErrors[key] = [SECRET_REENTER_MESSAGE];
  }
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError("Some fields are invalid", fieldErrors);
}
