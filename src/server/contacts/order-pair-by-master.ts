import type { DuplicatePair } from "./collect-duplicate-pairs";

export interface MasterStats {
  linkCount: number;
  createdAt: Date;
}

export type MasterReason = "MORE_LINKS" | "OLDER" | "ID_ORDER";

// Puts the record that stays on the left. Master rule: the record with more active company links stays; on a tie the
// older createdAt; if that ties too, the pair keeps its id order. Returns the pair and why the left one stays.
export function orderPairByMaster(
  pair: DuplicatePair,
  left: MasterStats,
  right: MasterStats,
): { pair: DuplicatePair; reason: MasterReason } {
  let rightStays = false;
  let reason: MasterReason = "ID_ORDER";
  if (left.linkCount !== right.linkCount) {
    rightStays = right.linkCount > left.linkCount;
    reason = "MORE_LINKS";
  } else if (left.createdAt.getTime() !== right.createdAt.getTime()) {
    rightStays = right.createdAt.getTime() < left.createdAt.getTime();
    reason = "OLDER";
  }
  if (!rightStays) return { pair, reason };
  return {
    reason,
    pair: {
      ...pair,
      leftContactId: pair.rightContactId,
      leftName: pair.rightName,
      leftContactType: pair.rightContactType,
      rightContactId: pair.leftContactId,
      rightName: pair.leftName,
      rightContactType: pair.leftContactType,
    },
  };
}
