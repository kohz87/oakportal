import { Card, KeyValue, type KeyValuePair } from "@/components/ui";

export interface RuleSummaryCardProps {
  code: string;
  authority: string;
  recurrenceLabel: string;
  appliesTo: string;
  plainRule: string;
  currentVersion: number | null;
}

// The facts about a rule that do not change with each draft.
export function RuleSummaryCard({ code, authority, recurrenceLabel, appliesTo, plainRule, currentVersion }: RuleSummaryCardProps) {
  const base: KeyValuePair[] = [
    ["Code", code],
    ["Authority", authority],
    ["Recurrence", recurrenceLabel],
    ["Applies to", appliesTo],
    ["Published", currentVersion === null ? "Not published yet" : "Version " + currentVersion],
  ];
  const pairs: KeyValuePair[] = plainRule === "" ? base : [["Rule", plainRule], ...base];
  return (
    <Card title="Rule">
      <KeyValue pairs={pairs} />
    </Card>
  );
}
