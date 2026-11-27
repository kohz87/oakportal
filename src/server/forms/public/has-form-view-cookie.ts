import { formViewCookieName } from "./form-view-cookie-name";

// Whether the Cookie header carries the "already counted" cookie of this form.
export function hasFormViewCookie(header: string | null, publicId: string): boolean {
  if (!header) return false;
  const name = formViewCookieName(publicId);
  return header.split(";").some((part) => part.trim().startsWith(name + "="));
}
