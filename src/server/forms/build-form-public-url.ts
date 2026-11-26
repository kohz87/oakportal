import { publicBaseUrl } from "@/server/requests/public-base-url";

// The public address of a form. Falls back to a path when no public base URL is configured.
export function buildFormPublicUrl(publicId: string, token?: { kind: "draft" | "link"; value: string }): string {
  const path = "/f/" + encodeURIComponent(publicId) + (token ? "?" + (token.kind === "draft" ? "draft" : "link") + "=" + encodeURIComponent(token.value) : "");
  const base = publicBaseUrl();
  return base ? base.replace(/\/+$/, "") + path : path;
}
