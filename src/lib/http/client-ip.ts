// First address in x-forwarded-for, else x-real-ip.
export function clientIp(h: Headers): string | undefined {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || undefined;
}
