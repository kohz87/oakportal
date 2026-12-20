import { formDraftCookieName } from "./form-draft-cookie-name";
import { formTokenSchema } from "./schemas";

// The draft token the Cookie header carries for this form, or null when there is none or it is not shaped like a token.
export function readFormDraftCookie(header: string | null, publicId: string): string | null {
  if (!header) return null;
  const name = formDraftCookieName(publicId);
  const part = header.split(";").map((item) => item.trim()).find((item) => item.startsWith(name + "="));
  if (!part) return null;
  const parsed = formTokenSchema.safeParse(part.slice(name.length + 1));
  return parsed.success ? parsed.data : null;
}
