// Which open signers must sign before this one, by the envelope's signing mode. Client-safe: no server imports.
export interface TurnSigner {
  id: string;
  type?: string;
  status: string;
  signingOrder: number | null;
  signingGroup: string | null;
}

const GROUP_RANK: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

// One step ahead in a sequential envelope, or an earlier group (a null group is A) in a mixed one. Everyone else, including
// everyone in a parallel envelope, is not ahead. Copy and CC people and anyone who has signed or declined never count.
export function signersAhead<T extends TurnSigner>(recipient: TurnSigner, all: readonly T[], mode: string): T[] {
  if (mode !== "SEQUENTIAL" && mode !== "MIXED") return [];
  const open = all.filter(
    (other) =>
      other.id !== recipient.id &&
      (other.type === undefined || other.type === "SIGNER") &&
      other.status !== "SIGNED" &&
      other.status !== "DECLINED",
  );
  if (mode === "SEQUENTIAL") {
    return open.filter((other) => (other.signingOrder ?? 0) < (recipient.signingOrder ?? 0));
  }
  const rank = (signer: TurnSigner) => GROUP_RANK[signer.signingGroup ?? "A"] ?? 0;
  return open.filter((other) => rank(other) < rank(recipient));
}
