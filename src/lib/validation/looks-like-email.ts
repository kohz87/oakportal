import { z } from "zod";

// Whether a typed or stored address has the shape the server accepts (z.email, 254 characters at most), so a form can say what
// is wrong next to the field and nothing is added that the next save would refuse. The server checks again.
export function looksLikeEmail(text: string): boolean {
  const address = text.trim();
  return address.length <= 254 && z.email().safeParse(address).success;
}
