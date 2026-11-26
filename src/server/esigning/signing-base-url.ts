import { ValidationError } from "@/lib/errors";
import { publicBaseUrl } from "@/server/requests/public-base-url";

// The base for signing links. Refuses when no public URL is configured, so no link is ever relative.
export function signingBaseUrl(): string {
  const base = publicBaseUrl();
  if (!base) throw new ValidationError("Set APP_PUBLIC_URL or APP_URL before sending signing links.");
  return base.replace(/\/+$/, "");
}
