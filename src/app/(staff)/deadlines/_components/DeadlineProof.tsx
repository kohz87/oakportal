import Link from "next/link";
import { Card, KeyValue } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { DeadlineDetailRow } from "./DeadlineDetail";

// The record of a closed or waived deadline: the note and file for a filing, or the reason for a waiver.
export function DeadlineProof({ detail }: { detail: DeadlineDetailRow }) {
  if (detail.status === "WAIVED") {
    return (
      <Card title="Waived">
        <KeyValue
          pairs={[
            ["Reason", detail.waiverReason ?? "None given"],
            ["Waived on", detail.waivedAt ? formatDateTime(detail.waivedAt) : "—"],
          ]}
        />
      </Card>
    );
  }
  const file = detail.proofFile;
  return (
    <Card title="Proof" subtitle="Kept with the deadline">
      <KeyValue
        pairs={[
          ["Closed", detail.completedAt ? formatDateTime(detail.completedAt) : "—"],
          ["Note", detail.closedProofNote ?? "None"],
          [
            "File",
            file ? (
              <Link key="proof" href={"/deadlines/proof/" + detail.id} prefetch={false}>
                {file.name + " (" + String(Math.max(1, Math.round(Number(file.sizeBytes) / 1024))) + " KB)"}
              </Link>
            ) : (
              "None"
            ),
          ],
        ]}
      />
    </Card>
  );
}
