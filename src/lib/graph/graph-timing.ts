// The clock, the wait a call uses between tries, and the time one request may take. Tests pass their own, so no test really waits.
export interface GraphTiming {
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  /** How long one request may take before it is given up. Default GRAPH_TIMEOUT_MS. */
  timeoutMs?: number;
}
