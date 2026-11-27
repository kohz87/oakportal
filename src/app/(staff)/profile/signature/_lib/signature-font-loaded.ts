import { primaryFamily } from "./primary-family";

export const FONT_WAIT_MS = 5000;

// Waits for the real signature font face (not a fallback) and reports whether it loaded.
export async function signatureFontLoaded(family: string): Promise<boolean> {
  const primary = primaryFamily(family);
  const face = [...document.fonts].find((f) => f.family.replace(/["']/g, "") === primary);
  if (!face) return false;
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, FONT_WAIT_MS));
  await Promise.race([face.load().then(() => undefined, () => undefined), timeout]);
  return face.status === "loaded";
}
