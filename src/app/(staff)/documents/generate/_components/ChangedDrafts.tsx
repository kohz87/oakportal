"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { GeneratedPdfPreview } from "../../generated/[id]/_components/GeneratedPdfPreview";
import { signerEmailProblems } from "../_lib/signer-email-problems";
import type { SendRow } from "../_lib/use-send-batch";

export interface ChangedDraftsProps {
  row: SendRow;
  /** The company's. */
  name: string;
  busy: boolean;
  onSend: () => void;
}

// The documents of one company that are not as the person saw them, as they are now, with the word to send them so. That waits until each is on the screen, or, where it cannot be drawn,
// until its PDF was opened. One that changes once more is refused, and shown here again.
export function ChangedDrafts({ row, name, busy, onSend }: ChangedDraftsProps) {
  const [looked, setLooked] = useState<Record<string, "drawn" | "failed" | "opened">>({});
  const put = (key: string, how: "drawn" | "failed" | "opened") => setLooked((all) => (all[key] === "opened" || all[key] === how ? all : { ...all, [key]: how }));
  const waits = row.toLook.some(({ id, revision }) => !["drawn", "opened"].includes(looked[id + revision] ?? ""));
  const wrong = Object.keys(signerEmailProblems(row.job.signers)).length > 0;
  return (
    <div className="stack sent-look">
      {row.toLook.map(({ id, title, revision }) => {
        const src = "/documents/generated/" + id + "/file?revision=" + revision;
        return (
          <section key={id + revision} className="stack" aria-label={title}>
            <div className="card-h">
              <h3 className="sent-look-name">{title}</h3>
              <span className="acts">
                {looked[id + revision] === "failed" ? (
                  <ButtonLink size="sm" href={src} prefetch={false} target="_blank" rel="noreferrer" aria-label={"Open the PDF of " + title + " (opens in a new tab)"} onClick={() => put(id + revision, "opened")}>
                    Open the PDF
                  </ButtonLink>
                ) : null}
                <ButtonLink size="sm" href={"/documents/generated/" + id + "/edit"} target="_blank" rel="noreferrer" aria-label={"Change " + title + " (opens in a new tab)"}>
                  Change it
                </ButtonLink>
              </span>
            </div>
            <GeneratedPdfPreview src={src} onDrawn={(drawn) => put(id + revision, drawn ? "drawn" : "failed")} />
          </section>
        );
      })}
      {waits || wrong ? (
        <p className="mut" role="status">
          {wrong ? "Check the email addresses above." : Object.values(looked).includes("failed") ? "Open the PDF first. Then you can send it." : "Showing the document…"}
        </p>
      ) : null}
      <Button variant="primary" disabled={busy || waits || wrong} onClick={onSend} aria-label={"Send it like this for " + name}>
        Send it like this
      </Button>
    </div>
  );
}
