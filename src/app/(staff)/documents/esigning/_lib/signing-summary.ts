import type { EnvelopeFollowUp } from "@/server/esigning/load-envelope-follow-ups";

export interface SigningSummary {
  total: number;
  signed: number;
  heading: string;
  groups: { label: string | null; names: string[] }[];
}

const ENDED = new Set(["VOIDED", "DECLINED", "EXPIRED"]);
const OPEN = new Set(["SENT", "IN_PROGRESS"]);
const NO_STEP = Number.MAX_SAFE_INTEGER;

// Who has signed and who is still to, for the progress layer and its heading. Signed signers are counted but not named; the
// waiting ones are grouped by step (sequential) or group (mixed), the current one first and the ones with no step last ("Later").
// Only on an open envelope does the first of those groups read "(now)". Declined signers follow in a "Declined" group. Pure.
export function signingSummary(
  order: string,
  status: string,
  signers: EnvelopeFollowUp["signers"],
): SigningSummary {
  const signed = signers.filter((signer) => signer.status === "SIGNED").length;
  const declined = signers.filter((signer) => signer.status === "DECLINED");
  const waiting = signers.filter(
    (signer) => signer.status !== "SIGNED" && signer.status !== "DECLINED",
  );
  const heading =
    signers.length === 0
      ? "No signers yet"
      : ENDED.has(status)
        ? "Did not sign"
        : waiting.length === 0 && declined.length === 0
          ? "Everyone has signed"
          : waiting.length === 0
            ? "Not signed"
            : "Still to sign";
  const name = (signer: { name: string; status: string }) =>
    signer.status === "VIEWED" ? signer.name + " (opened)" : signer.name;
  const groups: SigningSummary["groups"] = [];
  if (order === "PARALLEL") {
    if (waiting.length > 0)
      groups.push({ label: null, names: waiting.map(name) });
  } else {
    // The rank of each step among all the signers' steps, so "Step 2" is the second step of the envelope, not the number stored.
    const steps = [
      ...new Set(
        signers
          .map((signer) => signer.step)
          .filter((step): step is number => step !== null),
      ),
    ].sort((a, b) => a - b);
    const prefix = order === "SEQUENTIAL" ? "Step " : "Group ";
    const ordered = [...waiting].sort(
      (a, b) => (a.step ?? NO_STEP) - (b.step ?? NO_STEP),
    );
    for (const signer of ordered) {
      const label =
        signer.step === null
          ? "Later"
          : prefix + (steps.indexOf(signer.step) + 1);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.names.push(name(signer));
      else groups.push({ label, names: [name(signer)] });
    }
    const current = groups.find((group) => group.label !== "Later");
    if (current && OPEN.has(status)) current.label = `${current.label} (now)`;
  }
  if (declined.length > 0)
    groups.push({ label: "Declined", names: declined.map(name) });
  return { total: signers.length, signed, heading, groups };
}
