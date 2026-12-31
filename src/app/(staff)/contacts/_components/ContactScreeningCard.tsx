import { RefreshWhileRunning } from "@/app/(staff)/_shared/RefreshWhileRunning";
import { OpenMatch } from "@/app/(staff)/_shared/screening/OpenMatch";
import { RunCheckButton } from "@/app/(staff)/_shared/screening/RunCheckButton";
import { ButtonLink, Card, EmptyState, ListRow, StatusPill } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
import type { ContactScreeningView } from "@/server/contacts/screening/list-contact-screenings";
import { screeningStatus } from "@/server/contacts/screening/screening-status";
import type { CheckState } from "@/server/screening/check-state";
import type { ScreeningControls } from "@/server/screening/load-screening-controls";
import { AddScreeningButton } from "./AddScreeningButton";

export interface ContactScreeningCardProps {
  contactId: string;
  name: string;
  /** The newest check first. */
  results: readonly ContactScreeningView[];
  /** A check in Sentroweb that is under way or gave no result. */
  state: CheckState;
  /** For an Admin, who runs checks, adds results and decides on possible matches. */
  controls: ScreeningControls | null;
  today: string;
}

// The screening results of this contact, which count for every company they belong to: the latest, then the earlier ones, each with who checked, what Sentroweb found and what was decided.
export function ContactScreeningCard({ contactId, name, results, state: { progress, failure }, controls, today }: ContactScreeningCardProps) {
  const status = screeningStatus(results);
  const isOpenLater = status === "Possible match" && screeningStatus(results.slice(0, 1)) !== status;
  const actions = controls ? (
    <span className="acts">
      {progress ? null : <RunCheckButton target={{ contactId }} name={name} candidates={controls.candidates} isReady={controls.address !== null} />}
      <AddScreeningButton contactId={contactId} today={today} />
    </span>
  ) : undefined;
  return (
    <Card title="Screening" subtitle="AML/CFT checks of this contact, for every company they belong to." actions={actions}>
      <RefreshWhileRunning active={progress !== null} />
      {progress ? (
        <p className="run-note" role="status">
          {progress === "Waiting" ? "Waiting for the check in Sentroweb." : "Checking in Sentroweb now."}
        </p>
      ) : null}
      {results.length === 0 && !failure ? (
        progress ? null : <EmptyState title="Not screened yet" description={controls ? undefined : "An Admin runs the check or adds the results."} />
      ) : (
        <div className="list">
          {failure ? <ListRow className="screening-row" title="Last check" subtitle={failure.reason + " This is not a clear result."} right={<StatusPill status="No result" />} /> : null}
          {results.map((one, at) => {
            const isOpen = one.outcome === "POSSIBLE_MATCH" && one.decision === null;
            const by = (who: string | null) => (who ? " by " + who : "");
            const found = one.outcome === "CLEAR" ? "" : isOpen ? "Possible match, nobody has decided on it yet" : "Possible match, looked at" + by(one.decidedBy) + (one.decision === "RULED_OUT" ? " and ruled out" : " and confirmed") + (one.decisionNote ? ": " + one.decisionNote : "");
            return [
              <ListRow
                key={one.id}
                className="screening-row"
                title={at === 0 ? "Latest result" : "Earlier result"}
                subtitle={["Checked " + dateText(one.checkedOn) + by(one.createdBy) + (one.sentroweb ? " with Sentroweb" : ""), found, one.note].filter(Boolean).join(". ")}
                right={
                  <span className="acts">
                    {one.sentroweb?.reportId ? (
                      <ButtonLink size="sm" href={"/documents/vault/" + one.sentroweb.reportId}>
                        Report
                      </ButtonLink>
                    ) : null}
                    <StatusPill status={screeningStatus([one])} />
                  </span>
                }
              />,
              isOpen ? <OpenMatch key={one.id + "-open"} of={{ screeningId: one.id }} matches={one.sentroweb?.matches ?? []} matchCount={one.sentroweb?.matchCount ?? 1} address={controls?.address ?? null} canDecide={controls !== null} /> : null,
            ];
          })}
        </div>
      )}
      {isOpenLater ? <p className="foot-note">An earlier possible match is still open, so this contact is not shown as clear.</p> : null}
    </Card>
  );
}
