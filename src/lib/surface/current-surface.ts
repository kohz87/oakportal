// Which surface this process serves. Read from APP_SURFACE at call time.
// Unset or empty means "staff". Any other value is a configuration error and throws.
export function currentSurface(): "staff" | "public" {
  const raw = process.env.APP_SURFACE;
  if (raw === undefined || raw === "" || raw === "staff") return "staff";
  if (raw === "public") return "public";
  throw new Error('APP_SURFACE must be "staff" or "public"');
}
