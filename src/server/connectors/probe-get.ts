import { resolveAllowedHost } from "./assert-allowed-host";

export interface ProbeResult {
  ok: boolean;
  status: number;
}

// One GET with a timeout. The host is checked first (public addresses only in production). Redirects are not followed.
// Network errors and refused hosts give status 0. The response body is not read.
export async function probeGet(url: string, headers: Record<string, string>): Promise<ProbeResult> {
  try {
    const target = new URL(url);
    await resolveAllowedHost(target.hostname, { kind: "http", port: Number(target.port) || (target.protocol === "https:" ? 443 : 80) });
    const res = await fetch(url, { method: "GET", headers, redirect: "manual", signal: AbortSignal.timeout(10_000) });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}
