import { FLASH_COOKIE, FLASH_TEXT } from "./flash-cookie";

// The message waiting in a document.cookie string, as its fixed text, or null. An unknown code gives null.
export function readFlashText(cookieText: string): string | null {
  for (const part of cookieText.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name !== FLASH_COOKIE) continue;
    const code = rest.join("=");
    return Object.hasOwn(FLASH_TEXT, code) ? FLASH_TEXT[code as keyof typeof FLASH_TEXT] : null;
  }
  return null;
}
