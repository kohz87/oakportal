export interface ActivationCandidate {
  id: string;
  type: string;
  signingOrder: number | null;
  signingGroup: string | null;
}

const GROUP_ORDER = ["A", "B", "C", "D"];

// Which signers get links when the envelope is sent: everyone (parallel), the lowest step (sequential),
// or every signer of the first group that has signers (mixed). CC recipients never get links.
export function firstActiveSignerIds(order: string, recipients: readonly ActivationCandidate[]): string[] {
  const signers = recipients.filter((recipient) => recipient.type === "SIGNER");
  if (order === "PARALLEL") return signers.map((recipient) => recipient.id);
  if (order === "SEQUENTIAL") {
    const steps = signers.map((recipient) => recipient.signingOrder).filter((step): step is number => step !== null);
    if (steps.length === 0) return [];
    const first = Math.min(...steps);
    return signers.filter((recipient) => recipient.signingOrder === first).map((recipient) => recipient.id);
  }
  const groups = signers.map((recipient) => recipient.signingGroup).filter((group): group is string => group !== null);
  const first = GROUP_ORDER.find((group) => groups.includes(group));
  if (!first) return [];
  return signers.filter((recipient) => recipient.signingGroup === first).map((recipient) => recipient.id);
}
