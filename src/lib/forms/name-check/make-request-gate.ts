export interface RequestGate {
  /** Starts a request and returns its token. */
  begin(): number;
  /** True only for the most recent token: an older request that answers late is dropped. */
  isLatest(token: number): boolean;
}

// Tracks which of several overlapping requests is the newest, so only that one may change what is shown.
export function makeRequestGate(): RequestGate {
  let latest = 0;
  return {
    begin() {
      latest += 1;
      return latest;
    },
    isLatest(token) {
      return token === latest;
    },
  };
}
