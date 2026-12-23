import { Button, ButtonLink } from "@/components/ui";
import { sendActions } from "../_lib/send-actions";
import type { SendRow } from "../_lib/use-send-batch";

export interface SendRowActionsProps {
  row: SendRow;
  /** The company's. */
  name: string;
  busy: boolean;
  onAgain: (row: SendRow, how?: "again" | "anew" | "esign") => void;
  onLeave: (row: SendRow) => void;
}

// The ways on from a company whose envelope did not go out (sendActions).
export function SendRowActions({ row, name, busy, onAgain, onLeave }: SendRowActionsProps) {
  const leave = (
    <Button key="leave" size="sm" disabled={busy} onClick={() => onLeave(row)} aria-label={"Leave out " + name}>
      Leave out
    </Button>
  );
  if (row.status === "changed") return leave;
  if (row.status !== "failed" || !row.stop) return null;
  const { kind, documentIds } = row.stop;
  return (
    <>
      {sendActions(kind).map((action) => {
        if (action === "leave") return leave;
        if (action === "again") return <Button key={action} size="sm" disabled={busy} onClick={() => onAgain(row)} aria-label={"Try again for " + name}>Try again</Button>;
        if (action === "anew") return <Button key={action} size="sm" disabled={busy} onClick={() => onAgain(row, "anew")} aria-label={"Make it anew for " + name}>Make it anew</Button>;
        // The envelope there is has a link of its own beside these.
        if (action === "esign") return row.envelopeId ? null : <Button key={action} size="sm" disabled={busy} onClick={() => onAgain(row, "esign")} aria-label={"Finish in e-signing: " + name}>Finish in e-signing</Button>;
        if (action === "open") {
          return documentIds.map((id, at) => (
            <ButtonLink key={id} size="sm" href={"/documents/generated/" + id + "/edit"} target="_blank" rel="noreferrer" aria-label={"Open draft " + (at + 1) + " of " + name + " (opens in a new tab)"}>
              {"Open the draft" + (documentIds.length > 1 ? " " + (at + 1) : "")}
            </ButtonLink>
          ));
        }
        if (action === "drafts") return <ButtonLink key={action} size="sm" href="/documents/generated">Open Generated documents</ButtonLink>;
        // From the start, without anything of this batch: by itself the page would stay as it is, on its own address.
        if (action === "restart") return <ButtonLink key={action} size="sm" reload href={"/documents/generate?companyId=" + row.job.companyId}>Make the documents again</ButtonLink>;
        return null;
      })}
    </>
  );
}
