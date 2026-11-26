export interface Placement {
  signingOrder: number | null;
  signingGroup: "A" | "B" | "C" | "D" | null;
}

export interface PlacementInput {
  type: "SIGNER" | "CC";
  order: number | null;
  group: "A" | "B" | "C" | "D" | null;
}

const GROUP_INDEX: Record<"A" | "B" | "C" | "D", number> = { A: 1, B: 2, C: 3, D: 4 };

// Where a recipient sits in the signing order. CC recipients and parallel signers have no step.
// Sequential steps default to the signer's position; mixed signers get their group (A by default) and its index.
export function placementFor(storedOrder: string, recipient: PlacementInput, signerStep: number): Placement {
  if (recipient.type === "CC" || storedOrder === "PARALLEL") return { signingOrder: null, signingGroup: null };
  if (storedOrder === "SEQUENTIAL") return { signingOrder: recipient.order ?? signerStep, signingGroup: null };
  const group = recipient.group ?? "A";
  return { signingOrder: GROUP_INDEX[group], signingGroup: group };
}
