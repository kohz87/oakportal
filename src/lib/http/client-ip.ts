// The client address for rate limits and evidence. server.mjs always sets x-oak-socket-ip from the real socket.
// x-forwarded-for is believed only when TRUST_PROXY=true (a proxy or firewall in front writes it): then the rightmost
// entry, which that proxy appended, is used. Otherwise a client-sent header is ignored. Never returns a shared
// placeholder: callers get undefined when there is no address and must not pool such callers into one bucket.
export function clientIp(h: Headers): string | undefined {
  if (process.env.TRUST_PROXY === "true") {
    const parts = (h.get("x-forwarded-for") ?? "").split(",").map((part) => part.trim()).filter(Boolean);
    const last = parts[parts.length - 1];
    if (last) return last;
  }
  return h.get("x-oak-socket-ip")?.trim() || undefined;
}
