import { cookies } from "next/headers";
import { isCookieSecure } from "@/lib/auth/is-cookie-secure";
import { FLASH_COOKIE, FLASH_SECONDS, type FlashCode } from "./flash-cookie";

// Leaves a message for the next page to show as a toast (see FlashToast): a code from FLASH_TEXT, never free text. It never fails
// a save: outside a request (a test) there is nowhere to leave it, and the message is simply not shown.
export async function setFlashMessage(code: FlashCode): Promise<void> {
  try {
    const jar = await cookies();
    jar.set(FLASH_COOKIE, code, { path: "/", maxAge: FLASH_SECONDS, sameSite: "lax", httpOnly: false, secure: isCookieSecure() });
  } catch {
    // no request to attach it to
  }
}
