import Link from "next/link";
import { Card, ListRow, Pill } from "@/components/ui";
import { DuplicateDecisionForm } from "./DuplicateDecisionForm";
import { MergeDuplicateButton } from "./MergeDuplicateButton";

export interface DuplicateCandidateView {
  contactId: string;
  fullName: string;
  contactType: string;
  reasons: string[];
}

export interface DuplicatesCardProps {
  contactId: string;
  fullName: string;
  candidates: readonly DuplicateCandidateView[];
  // Merging archives a contact, so it needs contacts:delete.
  canMerge: boolean;
}

const REASON_LABEL: Record<string, string> = {
  SAME_ID_NUMBER: "Same ID number",
  SAME_NAME_AND_CONTACT: "Same name and a shared email or phone",
  SIMILAR_NAME: "Very similar company name",
};

// Possible duplicates of this contact. Hidden when there are none.
export function DuplicatesCard({ contactId, fullName, candidates, canMerge }: DuplicatesCardProps) {
  if (candidates.length === 0) return null;
  return (
    <Card title="Possible duplicates" subtitle="These records may describe the same person or company">
      <div className="list">
        {candidates.map((candidate) => (
          <div key={candidate.contactId}>
            <ListRow
              title={<Link href={"/contacts/" + candidate.contactId}>{candidate.fullName}</Link>}
              subtitle={candidate.reasons.map((reason) => REASON_LABEL[reason] ?? reason).join(" · ")}
              right={<Pill tone="grey">{candidate.contactType === "CORPORATE" ? "Corporate" : "Individual"}</Pill>}
            />
            <div className="contact-inline contact-pad">
              <DuplicateDecisionForm contactId={contactId} candidateId={candidate.contactId} />
              {canMerge ? (
                <MergeDuplicateButton
                  masterContactId={contactId}
                  masterName={fullName}
                  sourceContactId={candidate.contactId}
                  sourceName={candidate.fullName}
                  matchingReasons={candidate.reasons.map((reason) => REASON_LABEL[reason] ?? reason)}
                />
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
