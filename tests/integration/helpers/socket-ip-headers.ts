import { signSocketIp } from "@/server/mcp/auth/sign-socket-ip";

// The two headers server.mjs adds from the real socket: the address and its signature (keyed from SESSION_SECRET).
export function socketIpHeaders(ip: string): Record<string, string> {
  return { "x-oak-socket-ip": ip, "x-oak-socket-sig": signSocketIp(ip, process.env.SESSION_SECRET!) };
}
