import { Card, EmptyState, ListRow, StatusPill } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
import type { ContactScreeningView } from "@/server/contacts/screening/list-contact-screenings";
import { screeningStatus } from "@/server/contacts/screening/screening-status";
import { AddScreeningButton } from "./AddScreeningButton";
import { DecideScreeningButton } from "./DecideScreeningButton";

export interface ContactScreeningCardProps {
  contactId: string;
  /** The newest check first. */
  results: readonly ContactScreeningView[];
  /** An Admin adds results and decides on possible matches. */
  canRecord: boolean;
  today: string;
}

// The screening results of this contact, which count for every company they belong to: the latest, then the earlier ones, each with who checked and what was decided.
export function ContactScreeningCard({ contactId, results, canRecord, today }: ContactScreeningCardProps) {
  const status = screeningStatus(results);
  const isOpenLater = status === "Possible match" && screeningStatus(results.slice(0, 1)) !== status;
  return (
    <Card title="Screening" subtitle="AML/CFT checks of this contact, for every company they belong to." actions={canRecord ? <AddScreeningButton contactId={contactId} today={today} /> : undefined}>
      {results.length === 0 ? (
        <EmptyState title="Not screened yet" description={canRecord ? undefined : "An Admin adds the results."} />
      ) : (
        <div className="list">
          {results.map((one, at) => {
            const isOpen = one.outcome === "POSSIBLE_MATCH" && one.decision === null;
            const by = (name: string | null) => (name ? " by " + name : "");
            const found = one.outcome === "CLEAR" ? "" : isOpen ? "Possible match, nobody has decided on it yet" : "Possible match, looked at" + by(one.decidedBy) + (one.decision === "RULED_OUT" ? " and ruled out" : " and confirmed") + (one.decisionNote ? ": " + one.decisionNote : "");
            return (
              <ListRow
                key={one.id}
                title={at === 0 ? "Latest result" : "Earlier result"}
                subtitle={["Checked " + dateText(one.checkedOn) + by(one.createdBy), found, one.note].filter(Boolean).join(". ")}
                right={
                  <span className="acts">
                    <StatusPill status={screeningStatus([one])} />
                    {isOpen && canRecord ? <DecideScreeningButton screeningId={one.id} /> : null}
                  </span>
                }
              />
            );
          })}
        </div>
      )}
      {isOpenLater ? <p className="foot-note">An earlier possible match is still open, so this contact is not shown as clear.</p> : null}
    </Card>
  );
}
