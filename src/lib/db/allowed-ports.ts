import { DEFAULT_ALLOWED_PORTS } from "./db-port-constants";

// Ports from OAKPORTAL_DB_PORTS (comma-separated). Empty or unset falls back to the default.
export function allowedPorts(): number[] {
  const raw = (process.env.OAKPORTAL_DB_PORTS ?? "").trim() || DEFAULT_ALLOWED_PORTS;
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map(Number);
}
