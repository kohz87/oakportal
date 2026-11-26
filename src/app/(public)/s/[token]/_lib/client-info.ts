// The IP address and browser recorded as evidence. Read from the request only for the audit trail, never to pick a surface.
export interface ClientInfo {
  ip: string | null;
  userAgent: string | null;
}

export function clientInfo(request: Request): ClientInfo {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || null;
  return { ip, userAgent: request.headers.get("user-agent")?.slice(0, 500) ?? null };
}
