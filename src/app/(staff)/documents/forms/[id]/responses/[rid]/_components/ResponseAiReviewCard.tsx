import type { ReactNode } from "react";
import { Card, KeyValue, Pill, type PillTone } from "@/components/ui";
import { aiReviewStatusText } from "@/server/forms/ai-review-status-text";
import type { AiReview } from "@/server/forms/read-ai-review";

export interface ResponseAiReviewCardProps {
  review: AiReview | null;
  /** The stored "needs a look" flag (the list column). */
  flagged: boolean;
  resolvedDateText: string | null;
  processedDateText: string | null;
  /** The Resolve button slot, shown only when there is a warning to clear. */
  children?: ReactNode;
}

const SEVERITY: Record<"low" | "medium" | "high", { label: string; tone: PillTone }> = {
  low: { label: "Severity: Low", tone: "grey" },
  medium: { label: "Severity: Medium", tone: "amber" },
  high: { label: "Severity: High", tone: "red" },
};

// The stored AI review, read-only, whether an automation or the old system made it. Every word is plain text (React escapes it).
export function ResponseAiReviewCard({ review, flagged, resolvedDateText, processedDateText, children }: ResponseAiReviewCardProps): ReactNode {
  if (review === null && !flagged) return null;
  if (review === null) {
    return (
      <Card title="AI review">
        <p className="foot-note">The old system flagged this response but kept no details.</p>
        {children}
      </Card>
    );
  }
  const status = aiReviewStatusText(review, flagged);
  // A resolution belongs to one finding. Under a later review that found something else, or nothing, it is not shown.
  const resolvedThisFinding = review.resolvedWarningSignature === review.warningSignature && (review.warningSignature !== null || review.runKey === null);
  const severity = review.severity ? SEVERITY[review.severity] : null;
  const pairs: [string, string][] = [];
  if (processedDateText) pairs.push(["Reviewed", processedDateText]);
  if (review.attachmentCount > 0) pairs.push(["Files checked", String(review.attachmentCount)]);
  if (review.unsupportedAttachmentNames.length > 0) pairs.push(["Files it could not read", review.unsupportedAttachmentNames.join(", ")]);
  if (review.omittedAttachmentNames.length > 0) pairs.push(["Files left out", review.omittedAttachmentNames.join(", ")]);
  return (
    <Card title="AI review">
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <Pill tone={status.tone}>{status.text}</Pill>
        {severity ? <Pill tone={severity.tone}>{severity.label}</Pill> : null}
      </div>
      {review.summary ? <p style={{ overflowWrap: "anywhere" }}>{review.summary}</p> : null}
      {review.tags.length > 0 ? (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {review.tags.map((tag) => (
            <Pill key={tag} tone="grey">
              {tag}
            </Pill>
          ))}
        </div>
      ) : null}
      {review.sections.map((section, index) => (
        <div key={index} style={{ display: "grid", gap: 6 }}>
          <b style={{ overflowWrap: "anywhere" }}>{section.title}</b>
          {section.type === "text" ? <p style={{ overflowWrap: "anywhere", margin: 0 }}>{section.content}</p> : null}
          {section.type === "bullet_list" ? (
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {section.items.map((item, itemIndex) => (
                <li key={itemIndex} style={{ overflowWrap: "anywhere" }}>
                  {item}
                </li>
              ))}
            </ul>
          ) : null}
          {section.type === "key_value" ? <KeyValue pairs={section.entries.map((entry) => [entry.label, entry.value] as const)} /> : null}
        </div>
      ))}
      {pairs.length > 0 ? <KeyValue pairs={pairs.map(([label, value]) => [label, value] as const)} /> : null}
      {resolvedDateText && !flagged && resolvedThisFinding ? (
        <p className="foot-note">
          Resolved {resolvedDateText}. Reason: {review.resolvedReason ?? "no reason given"}
        </p>
      ) : null}
      {children}
      {review.runKey ? null : <p className="foot-note">This review was made in the old system. Oakportal does not run it again.</p>}
    </Card>
  );
}
