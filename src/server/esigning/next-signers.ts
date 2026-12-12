// Who an open envelope is waiting for. Parallel envelopes give a count; sequential and mixed ones name the next signers.
export type NextSigners =
  | { kind: "pending"; count: number }
  | { kind: "next"; signers: { name: string; opened: boolean }[] };

// The signers still to act, as the envelope's order says. A signer who has signed or declined is no longer waiting.
// Returns null when nobody is waiting. For sequential and mixed envelopes, the waiting signers at the lowest step
// (or group) are next; a signer with no step sorts last.
export function nextSigners(
  order: string,
  signers: readonly { name: string; status: string; signingOrder: number | null }[],
): NextSigners | null {
  const waiting = signers.filter((signer) => signer.status !== "SIGNED" && signer.status !== "DECLINED");
  if (waiting.length === 0) return null;
  if (order === "PARALLEL") return { kind: "pending", count: waiting.length };
  const stepOf = (signer: { signingOrder: number | null }): number => signer.signingOrder ?? Number.POSITIVE_INFINITY;
  const lowest = Math.min(...waiting.map(stepOf));
  const next = waiting.filter((signer) => stepOf(signer) === lowest);
  return { kind: "next", signers: next.map((signer) => ({ name: signer.name, opened: signer.status === "VIEWED" })) };
}
