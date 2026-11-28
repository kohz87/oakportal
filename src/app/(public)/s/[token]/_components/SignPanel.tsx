import type { SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { Button } from "@/components/ui/Button";
import { SignDocumentFields } from "./SignDocumentFields";
import { SignDocumentPages, type SignDocumentView } from "./SignDocumentPages";
import { SignForm } from "./SignForm";
import { SignatureCanvas } from "./SignatureCanvas";
import { DeclinePanel } from "./DeclinePanel";

// The signing screen: the signer's own documents with their field boxes, then one form that holds every answer, the
// signature drawn or typed, and the Sign button, so everything posts to the sign route together.
// In a staff preview (previewEnvelopeId set) the PDFs are read through the staff route, not the signing link.
export function SignPanel({ token, session, previewEnvelopeId }: { token: string; session: SigningSessionView; previewEnvelopeId?: string }) {
  const signatureFields = session.documents.flatMap((d) => d.fields).filter((f) => f.type === "SIGNATURE" || f.type === "INITIALS");
  const pages: SignDocumentView[] = session.documents.map((doc) => ({
    id: doc.id,
    name: doc.fileName,
    pageCount: doc.pageCount,
    fileUrl: previewEnvelopeId
      ? "/documents/esigning/" + encodeURIComponent(previewEnvelopeId) + "/documents/" + encodeURIComponent(doc.id) + "/file"
      : "/s/" + encodeURIComponent(token) + "/documents/" + encodeURIComponent(doc.id) + "/file",
    fields: doc.fields.map((f) => ({
      id: f.id,
      page: f.pageNumber,
      x: f.xPercent,
      y: f.yPercent,
      width: f.widthPercent,
      height: f.heightPercent,
      type: f.type,
      label: f.label,
    })),
  }));
  return (
    <>
      {session.envelope.message ? (
        <section className="card">
          <p className="auth-sub">{session.envelope.message}</p>
        </section>
      ) : null}
      <SignDocumentPages documents={pages} />
      <SignForm token={token} needsSignature={signatureFields.length > 0}>
        {session.documents.map((doc) => (
          <SignDocumentFields key={doc.id} doc={doc} />
        ))}
        {signatureFields.length > 0 ? <SignatureCanvas /> : null}
        <Button type="submit" variant="primary">Sign</Button>
      </SignForm>
      <DeclinePanel token={token} />
    </>
  );
}
