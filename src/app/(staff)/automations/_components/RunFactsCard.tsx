import Link from "next/link";
import { Card, KeyValue, Pill } from "@/components/ui";

export interface RunFactsCardProps {
  triggerLabel: string;
  // "Response", "Signing", "Document" or "Company".
  subjectTitle: string;
  responseLabel: string;
  responseHref: string | null;
  // Each condition the run was matched with, true or false.
  rules: { label: string; met: boolean }[];
  causedBy: string;
  occurredAtText: string;
  skipReason: string | null;
  facts: { label: string; value: string }[];
  factsTitle?: string;
}

// What the run was about: the event, why it was skipped if it was, and the answers or company details the conditions were checked on (masked).
export function RunFactsCard({ triggerLabel, subjectTitle, responseLabel, responseHref, rules, causedBy, occurredAtText, skipReason, facts, factsTitle = "Answers it was checked on (ID numbers are masked)" }: RunFactsCardProps) {
  return (
    <Card title="What happened">
      <KeyValue
        pairs={[
          ["Trigger", triggerLabel],
          [subjectTitle, responseHref ? <Link key="response" href={responseHref}>{responseLabel}</Link> : responseLabel],
          ["Caused by", causedBy],
          ["Happened at", occurredAtText],
          ...(skipReason ? ([["Why it did not run", skipReason]] as [string, string][]) : []),
        ]}
      />
      {rules.length > 0 ? (
        <div className="stack">
          <b>Conditions</b>
          <ul className="list">
            {rules.map((rule, index) => (
              <li key={index} className="row-center">
                {rule.label}
                <Pill tone={rule.met ? "green" : "grey"}>{rule.met ? "True" : "False"}</Pill>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {facts.length > 0 ? (
        <div className="stack">
          <b>{factsTitle}</b>
          <KeyValue pairs={facts.map((fact) => [fact.label, fact.value] as [string, string])} />
        </div>
      ) : null}
    </Card>
  );
}
