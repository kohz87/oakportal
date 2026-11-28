// Reads a CSS custom property from the page (for canvas drawing, which cannot use a class). Falls back to black when the
// token is missing or there is no page style to read (a test or a server render).
export function readCssToken(name: string): string {
  if (typeof getComputedStyle !== "function" || typeof document === "undefined") return "black";
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || "black";
}
