// The only places a Score trigger may point at this machine: the literals 127.0.0.1, ::1 and localhost, on Score's own
// port (8740) or a port listed in SCORE_LOCAL_PORTS (comma separated). Any other name that resolves to loopback is refused.
const LOCAL_NAMES = new Set(["127.0.0.1", "::1", "localhost"]);
const DEFAULT_SCORE_PORT = 8740;

export function isScoreLocalTarget(name: string, port: number, env: Record<string, string | undefined> = process.env): boolean {
  if (!LOCAL_NAMES.has(name.toLowerCase())) return false;
  const extra = (env.SCORE_LOCAL_PORTS ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((value) => Number.isInteger(value) && value > 0 && value < 65536);
  return port === DEFAULT_SCORE_PORT || extra.includes(port);
}
