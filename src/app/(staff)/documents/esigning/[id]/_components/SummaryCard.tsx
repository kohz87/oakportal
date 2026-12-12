import { Card, Pill, ProgressBar } from "@/components/ui";
import { envelopeStatusView } from "../_lib/envelope-status-view";
import { CertificateIdCopy } from "./CertificateIdCopy";

// The first thing on an envelope page: the company and status on one line, how many signers have signed beside the bar, and the
// certificate ID quietly at the end.
export function SummaryCard({
  companyName,
  status,
  signed,
  total,
  certificateId,
}: {
  companyName: string | null;
  status: string;
  signed: number;
  total: number;
  certificateId: string;
}) {
  const view = envelopeStatusView(status);
  return (
    <Card className="esg-summary" title={companyName ?? "Ad hoc, no company"} actions={<Pill tone={view.tone}>{view.label}</Pill>}>
      <div className="esg-progress">
        <p className="esg-count">{signed + "/" + total + " signed"}</p>
        <ProgressBar value={total ? (signed / total) * 100 : 0} label="Signing progress" />
      </div>
      <CertificateIdCopy certificateId={certificateId} />
    </Card>
  );
}
