import { Card } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format-date-time";
import type { EnvelopeClosure } from "@/server/esigning/get-envelope-closure";

// Says, at the top of a closed envelope, why it is closed: who closed it, when, and the reason.
export function ClosedNotice({ closure }: { closure: EnvelopeClosure }) {
  const when = closure.at ? formatDateTime(closure.at) : null;
  if (closure.kind === "EXPIRED") {
    return (
      <Card title="Expired">
        <p>{when ? "The signing links expired on " + when + "." : "The signing links have expired."}</p>
      </Card>
    );
  }
  const verb = closure.kind === "VOIDED" ? "Voided" : "Declined";
  const line = verb + (closure.actor ? " by " + closure.actor : "") + (when ? " on " + when : "") + ".";
  return (
    <Card title={verb}>
      <p>{line}</p>
      <p>{closure.reason ? "Reason: " + closure.reason : "No reason given"}</p>
    </Card>
  );
}
