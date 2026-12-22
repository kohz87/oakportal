// The job reads the clock once, but a pass can take minutes. A lease or a backoff counted from that old time could be over before it
// starts, so it is counted from the present. A later "now" passed in (a test's clock) is kept.
export function laterOfNow(now: Date): Date {
  return new Date(Math.max(now.getTime(), Date.now()));
}
