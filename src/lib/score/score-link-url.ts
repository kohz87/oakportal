import { httpAddress } from "./http-address";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "0.0.0.0"]);

/**
 * Where the "Open Score" link goes, for a workspace that has a Score connection (baseUrl is null without one, and then there is
 * no link, whatever is configured). SCORE_PUBLIC_URL (the address staff reach Score at, such as https://10.1.1.199:8741) wins
 * when it is an http(s) address. Otherwise the connection's own address is used. A loopback address (the server's own) is never
 * offered, because it would not open on anyone's computer.
 */
export function scoreLinkUrl(baseUrl: string | null, env: Record<string, string | undefined> = process.env): string | null {
  const own = httpAddress(baseUrl ?? undefined);
  if (baseUrl === null || !own) return null;
  const chosen = httpAddress(env.SCORE_PUBLIC_URL) ?? own;
  return LOOPBACK.has(chosen.hostname.toLowerCase()) ? null : chosen.toString();
}
