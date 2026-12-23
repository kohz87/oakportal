// A CSS size in points: "10.5pt" and "14px" (a pixel is three quarters of a point). Null for any other unit.
export function sizeInPoints(css: string | null | undefined): number | null {
  const found = /^\s*(\d+(?:\.\d+)?)(pt|px)\s*$/i.exec(css ?? "");
  return found ? Number(found[1]) * (found[2]!.toLowerCase() === "px" ? 0.75 : 1) : null;
}
