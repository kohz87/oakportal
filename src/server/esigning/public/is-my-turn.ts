export type SigningOrderMode = "PARALLEL" | "SEQUENTIAL" | "MIXED";

export interface TurnRecipient {
  id: string;
  type: "SIGNER" | "CC";
  status: string;
  signingOrder: number | null;
  signingGroup: string | null;
  removedAt: Date | null;
}

const GROUP_RANK: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

// True when this signer may sign now. Parallel: every open signer. Sequential: the lowest open order. Mixed: the
// lowest open group (A before B, C, D); signers in that group may sign in any order.
export function isMyTurn(all: TurnRecipient[], me: TurnRecipient, mode: SigningOrderMode): boolean {
  if (me.type !== "SIGNER" || me.removedAt) return false;
  if (me.status === "SIGNED" || me.status === "DECLINED") return false;
  const open = all.filter((r) => r.type === "SIGNER" && !r.removedAt && r.status !== "SIGNED" && r.status !== "DECLINED");
  if (open.length === 0) return false;
  if (mode === "PARALLEL") return true;
  if (mode === "SEQUENTIAL") {
    const lowest = Math.min(...open.map((r) => r.signingOrder ?? 0));
    return (me.signingOrder ?? 0) === lowest;
  }
  const rank = (r: TurnRecipient) => GROUP_RANK[r.signingGroup ?? "A"] ?? 0;
  const lowest = Math.min(...open.map(rank));
  return rank(me) === lowest;
}
