// The rate-limit key for password submissions from a reset link: one per link (its row id) or one per client address.
export function resetSubmitKey(scope: "token" | "ip", id: string): string {
  return "reset-submit:" + scope + ":" + id;
}
