import { AppError } from "@/lib/errors";
import { unsupportedResourceMessage } from "./unsupported-resource-message";

// The generic refusal: a resource with no applier is never written from the inbox.
export function refuseUnsupportedResource(resource: string): never {
  throw new AppError(unsupportedResourceMessage(resource), "UNSUPPORTED_RESOURCE", 422);
}
