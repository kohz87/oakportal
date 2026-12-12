import { CopyLinkButton } from "../[id]/_components/CopyLinkButton";
import type { RowReminderPreview } from "../[id]/actions/preview-row-reminder-action";

// The body of the Remind dialog: who will be emailed, why nobody is when that is the case, and the waiting signers who get no
// email, each with their link to copy.
export function RemindChoices({ envelopeId, preview }: { envelopeId: string; preview: Extract<RowReminderPreview, { ok: true }> }) {
  return (
    <>
      {preview.send.length > 0 ? (
        <>
          <p>Will be emailed:</p>
          <ul>
            {preview.send.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : (
        <p>{preview.notice ?? "Nobody will be emailed."}</p>
      )}
      {preview.others.length > 0 ? (
        <>
          <p>{preview.send.length > 0 ? "Not emailed:" : "Waiting to sign:"}</p>
          <ul className="esg-manual">
            {preview.others.map((signer) => (
              <li key={signer.id}>
                <span>{signer.text}</span>
                {signer.canCopy ? <CopyLinkButton envelopeId={envelopeId} recipientId={signer.id} name={signer.name} /> : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
