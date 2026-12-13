import type { PillTone } from "@/components/ui/Pill";
import { statusLabel } from "@/components/ui/statusLabel";
import { statusTone } from "@/components/ui/statusTone";

// The status word and tone an envelope page shows. A sent envelope reads "In progress" in amber here; the shared labels keep
// their own wording everywhere else.
export function envelopeStatusView(status: string): { label: string; tone: PillTone } {
  if (status === "SENT" || status === "IN_PROGRESS") return { label: "In progress", tone: "amber" };
  return { label: statusLabel(status), tone: statusTone(status) };
}
