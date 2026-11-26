export interface ProbeResult {
  ok: boolean;
  status: number;
}

// One GET with a timeout. Network errors give status 0. The response body is not read.
export async function probeGet(url: string, headers: Record<string, string>): Promise<ProbeResult> {
  try {
    const res = await fetch(url, { method: "GET", headers, signal: AbortSignal.timeout(10_000) });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}
