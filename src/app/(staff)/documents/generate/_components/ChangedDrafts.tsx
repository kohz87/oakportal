import { Button, ButtonLink } from "@/components/ui";
import { GeneratedPdfPreview } from "../../generated/[id]/_components/GeneratedPdfPreview";
import type { SendRow } from "../_lib/use-send-batch";

export interface ChangedDraftsProps {
  row: SendRow;
  /** The company's. */
  name: string;
  busy: boolean;
  onSend: () => void;
}

// The documents of one company that are not as the person saw them, as they are now, with the word to send them so. One that changes once more is refused, and shown here again.
export function ChangedDrafts({ row, name, busy, onSend }: ChangedDraftsProps) {
  return (
    <div className="stack sent-look">
      {row.toLook.map(({ id, title, revision }) => (
        <section key={id} className="stack" aria-label={title}>
          <div className="card-h">
            <h3 className="sent-look-name">{title}</h3>
            <ButtonLink size="sm" href={"/documents/generated/" + id + "/edit"} target="_blank" rel="noreferrer" aria-label={"Change " + title + " (opens in a new tab)"}>
              Change it
            </ButtonLink>
          </div>
          <GeneratedPdfPreview src={"/documents/generated/" + id + "/file?revision=" + revision} />
        </section>
      ))}
      <Button variant="primary" disabled={busy} onClick={onSend} aria-label={"Send it like this for " + name}>
        Send it like this
      </Button>
    </div>
  );
}
