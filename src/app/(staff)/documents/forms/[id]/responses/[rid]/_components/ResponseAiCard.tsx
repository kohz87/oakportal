import { Card, ListRow, Pill } from "@/components/ui";

export interface ResponseAiCardProps {
  proposalStatus: string | null;
  flags: string[];
}

// Checks found on this response (intake flags). Nothing is changed by these; a person decides in intake.
export function ResponseAiCard({ proposalStatus, flags }: ResponseAiCardProps) {
  return (
    <Card title="AI review" subtitle="Checked before it goes into the record">
      {flags.length === 0 ? (
        <p className="foot-note">No issues found.</p>
      ) : (
        <div className="list">
          {flags.map((flag) => (
            <ListRow key={flag} title={flag} subtitle="Check before it goes into the record" right={<Pill tone="amber">Check</Pill>} />
          ))}
        </div>
      )}
      {proposalStatus ? <p className="foot-note">Intake item: {proposalStatus.toLowerCase()}</p> : null}
    </Card>
  );
}
