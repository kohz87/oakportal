import { primaryFamily } from "./primary-family";

export const FONT_WAIT_MS = 5000;

// Waits for the real signature font face (not a fallback) and reports whether it loaded.
export async function signatureFontLoaded(family: string): Promise<boolean> {
  const primary = primaryFamily(family);
  const face = [...document.fonts].find((f) => f.family.replace(/["']/g, "") === primary);
  if (!face) return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, FONT_WAIT_MS);
  });
  try {
    await Promise.race([face.load().then(() => undefined, () => undefined), timeout]);
  } finally {
    clearTimeout(timer);
  }
  return face.status === "loaded";
}
