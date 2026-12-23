"use client";

import { Button, ButtonLink, Card, Pill, type PillTone } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { SendRow } from "../_lib/use-send-batch";
import { ChangedDrafts } from "./ChangedDrafts";

export interface SendResultCardProps {
  rows: readonly SendRow[];
  /** Some are still on their way. */
  busy: boolean;
  companyName: (id: string) => string;
  onAgain: (row: SendRow) => void;
}

const VIEW: Record<SendRow["status"], { label: string; tone: PillTone }> = {
  waiting: { label: "Waiting", tone: "grey" },
  sending: { label: "Sending", tone: "blue" },
  sent: { label: "Sent", tone: "green" },
  draft: { label: "In e-signing", tone: "amber" },
  elsewhere: { label: "In e-signing", tone: "amber" },
  changed: { label: "Look again", tone: "amber" },
  failed: { label: "Not sent", tone: "red" },
};

// How each company's envelope went. One that did not go out says why, and can be tried again or finished in e-signing; one
// whose documents changed shows them first. The others are not held up.
export function SendResultCard({ rows, busy, companyName, onAgain }: SendResultCardProps) {
  const sent = rows.filter(({ status }) => status === "sent").length;
  const failed = rows.filter(({ status }) => status === "failed").length;
  const left = rows.filter(({ status }) => status === "draft" || status === "elsewhere").length;
  const toLook = rows.filter(({ status }) => status === "changed").length;
  const only = rows.length === 1 && rows[0]!.status === "sent" ? rows[0]!.envelopeId : null;
  const told = [sent > 0 || failed > 0 || toLook > 0 ? countNoun(sent, "envelope") + " sent" : "", failed > 0 ? failed + " not sent" : "", toLook > 0 ? toLook + " to look at again" : "", left > 0 ? left + " to finish in e-signing" : ""].filter(Boolean).join(", ") + ".";
  return (
    <Card
      title={busy ? "Sending for signing" : failed > 0 || toLook > 0 ? "Not everything was sent" : sent > 0 ? "Sent for signing" : "Ready in e-signing"}
      subtitle={busy ? "Keep this page open until it is done." : undefined}
      actions={
        busy ? null : (
          <ButtonLink variant="primary" href={"/documents/esigning" + (only ? "/" + only : "")}>
            {only ? "Open the envelope" : "Open e-signing"}
          </ButtonLink>
        )
      }
    >
      <p className="mut" role="status">
        {busy ? "" : told}
      </p>
      <div className="list">
        {rows.map((row) => {
          const name = companyName(row.job.companyId);
          const open = row.status === "draft" || row.status === "elsewhere" || row.status === "failed" ? "/documents/esigning/new?envelope=" : "/documents/esigning/";
          const people = countNoun(row.job.signers.length, "signer");
          return (
            <div key={row.job.companyId} className="li sent-row">
              <span className="a">
                <b>{name}</b>
                <span className={row.status === "failed" ? "form-error" : undefined}>{row.message || people}</span>
              </span>
              <span className="acts">
                {row.status === "failed" ? (
                  <Button size="sm" disabled={busy} onClick={() => onAgain(row)} aria-label={"Try again for " + name}>
                    Try again
                  </Button>
                ) : null}
                {row.envelopeId && !only ? (
                  <ButtonLink size="sm" href={open + row.envelopeId} aria-label={(open.endsWith("=") ? "Open in e-signing: " : "Open the envelope of ") + name}>
                    {open.endsWith("=") ? "Open in e-signing" : "Open"}
                  </ButtonLink>
                ) : null}
                <Pill tone={VIEW[row.status].tone}>{VIEW[row.status].label}</Pill>
              </span>
              {row.status === "changed" ? <ChangedDrafts row={row} name={name} busy={busy} onSend={() => onAgain(row)} /> : null}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
