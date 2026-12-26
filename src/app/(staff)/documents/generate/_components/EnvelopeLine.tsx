import { Button, ButtonLink } from "@/components/ui";
import { draftWorkflowHref } from "@/lib/links/draft-workflow-href";
import { envelopeActions } from "../_lib/envelope-actions";
import { envelopeHref } from "../_lib/envelope-href";
import type { EnvelopeRow } from "../_lib/use-batch-envelopes";

export interface EnvelopeLineProps {
  /** The company's. */
  name: string;
  companyId: string;
  /** Null before it was asked for. */
  row: EnvelopeRow | null;
  /** One of its documents could not be made. */
  unmade: boolean;
  busy: boolean;
  onMake: (how?: "again" | "anew" | "take") => void;
}

// Under a company's documents: its envelope, with the way there, or why there is none, with the ways on (envelopeActions).
export function EnvelopeLine({ name, companyId, row, unmade, busy, onMake }: EnvelopeLineProps) {
  const restart = (
    // From the start, without anything of this batch: by itself the page would stay as it is, on its own address.
    <ButtonLink key="restart" size="sm" reload href={"/documents/generate?companyId=" + companyId} aria-label={"Start again for " + name}>
      Start again
    </ButtonLink>
  );
  if (unmade && row?.status !== "making") {
    return (
      <div className="li sent-row boxed">
        <span className="a">
          <span>{row?.message || "Its envelope can be created once every document is made."}</span>
        </span>
        <span className="acts">{restart}</span>
      </div>
    );
  }
  if (!row) return null;
  const { kind, documentIds } = row.stop ?? { kind: null, documentIds: [] };
  const button = (how: "again" | "anew" | "take", label: string) => (
    <Button key={how} size="sm" disabled={busy} onClick={() => onMake(how)} aria-label={label + ": " + name}>
      {label}
    </Button>
  );
  return (
    <div className="li sent-row boxed" role="status">
      <span className="a">
        <b>{row.status === "making" ? "Creating the envelope…" : row.status === "ready" ? (row.message ? "Envelope in e-signing" : "Envelope ready in e-signing") : "No envelope yet"}</b>
        {row.message ? <span className={row.status === "stopped" ? "form-error" : undefined}>{row.message}</span> : null}
      </span>
      <span className="acts">
        {kind === null
          ? null
          : envelopeActions(kind).map((action) => {
              if (action === "again") return button("again", "Try again");
              if (action === "anew") return button("anew", "Make it anew");
              if (action === "take") return button("take", "Use it as it is now");
              if (action === "restart") return restart;
              if (action === "drafts") return <ButtonLink key={action} size="sm" href="/documents/generated">Open Generated documents</ButtonLink>;
              return documentIds.map((id, at) => (
                <ButtonLink key={id} size="sm" href={draftWorkflowHref(id)} target="_blank" rel="noreferrer" aria-label={"Open draft " + (at + 1) + " of " + name + " (opens in a new tab)"}>
                  {"Open the draft" + (documentIds.length > 1 ? " " + (at + 1) : "")}
                </ButtonLink>
              ));
            })}
        {row.envelopeId ? (
          <ButtonLink size="sm" href={envelopeHref(row.envelopeId)} aria-label={"Open the envelope of " + name}>
            Open in e-signing
          </ButtonLink>
        ) : null}
      </span>
    </div>
  );
}
